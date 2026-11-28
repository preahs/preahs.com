---
title: "Recovering an Offline Proxmox Host After a Failed NIC Port"
description: "My Proxmox host dropped off the network with every service on it. Triaging remotely over iDRAC, isolating a surge-damaged onboard NIC port, and repointing the bridge to a working port."
date: 2026-08-20
severity: high
tags: ["labs", "tech", "linux", "proxmox", "networking", "idrac", "hardware", "dell", "runbook"]
---

## Summary

On August 20, 2026, the Proxmox host in my homelab dropped off the network. Every service on it went down at once, including Tailscale, every Cloudflare Tunnel, the Proxmox web UI, SSH, and the 25+ LXC containers behind them.

I used iDRAC out-of-band access to triage the problem remotely. That ruled out a power failure, a hardware fault, and a crashed OS, and narrowed the problem to the host running with no network link. Once I was on site, a console session showed the bridge's uplink port (`eno1`) had no carrier. A substitution test isolated the fault to the port itself, and repointing the Proxmox bridge to a second onboard port (`eno2`) brought everything back without replacing hardware.

The likely root cause was a power surge during flooding earlier in the summer. The surge degraded the port, and it failed weeks later.


| **Impact**            | All services on the host unreachable (internal and public)           |
| --------------------- | -------------------------------------------------------------------- |
| **Detection**         | Host disappeared from Tailscale; public services stopped responding  |
| **Root cause**        | Failed Ethernet PHY on onboard port `eno1`, most likely surge damage |
| **Resolution**        | Moved `vmbr0` bridge membership from `eno1` to `eno2`                |
| **Hardware replaced** | None                                                                 |

## Environment

- **Server:** Dell PowerEdge R730 running Proxmox VE, with a 4-port Broadcom 5720 rNDC (`eno1` to `eno4`)
- **Out-of-band management:** iDRAC8 on its **dedicated** management port, with its own cable
- **Host networking:** a single Linux bridge (`vmbr0`) with `eno1` as its only physical member, carrying the host IP and every guest
- **Access paths:** Tailscale for private access, Cloudflare Tunnels for public services (no port forwarding at this site)
- **Site:** the server is at a location I have to travel to, behind an unmanaged switch

Addresses below are placeholders. The host is `10.0.10.10`, iDRAC is `10.0.10.20`, and the gateway is `10.0.10.1`.

## Timeline

1. **Outage noticed.** The host was unreachable over Tailscale. Public services behind Cloudflare Tunnels were down too.
2. **Remote triage over iDRAC.** iDRAC answered on the LAN even though the host did not. I worked through power state, event logs, and the console preview.
3. **On site.** I connected a monitor and keyboard, found `eno1` with no carrier, and isolated the fault with a cable swap.
4. **Fix applied.** I moved the bridge to `eno2`. The host, Tailscale, and the tunnels came back on their own within a couple of minutes.
5. **Follow-up.** I added monitoring that does not share the host's failure domain, plus surge protection for the Ethernet runs.

## Investigation

### 1. Scoping the failure

The first useful signal was that **everything** was down, including the Cloudflare Tunnels. Tunnels are outbound-only connections, so they don't depend on port forwarding, inbound firewall rules, or the public IP. If they were down too, the failure was below every individual service, at the host or the site network.

A photo of the front panel showed the normal blue LCD with no error code. That was less informative than it looked. The LCD is driven by iDRAC on standby power, so it only proves the power supplies have AC, not that the OS is running.

### 2. Reaching iDRAC

iDRAC responded on the LAN. A ping to the host returned `No route to host` and `Host is down`, not plain timeouts. Those are **ARP failures**. Nothing on the LAN answered for the host's IP at layer 2. A running Linux kernel answers ARP even when userspace is hung, so this meant either the OS wasn't running or the host had no link.

```sh
racadm serveraction powerstatus   # Server power status: ON
racadm getsel                     # System Event Log
racadm getsysinfo                 # clock, firmware, NIC MACs, thermals
```

What these showed:

- **Power was on.**
- **The System Event Log had nothing new.** The newest entry was months old, and `getsysinfo` confirmed the iDRAC clock was correct, so the log really was stale. No hardware fault had been recorded for this outage.
- **Exhaust temperature was barely above ambient.** That suggested an idle CPU, which fit a machine sitting at a prompt better than one running two dozen containers.

### 3. The key questions: is the OS up, and is iDRAC on its own port?

The Virtual Console on the iDRAC dashboard showed the normal Proxmox login banner. **The OS had booted completely.**

```sh
racadm get iDRAC.NIC.Selection   # Dedicated
```

iDRAC was on its dedicated port, which explained the whole picture. iDRAC had its own cable and its own path to the switch, so iDRAC being reachable said nothing about the host's network ports. The host was up and healthy with no working link. Every service rides on the host's networking, so one dead link takes all of them down together.

Two things I tried that didn't help:

- `racadm hwinventory NIC` reported link speed and duplex as "Not Applicable." In dedicated mode iDRAC has no sideband connection to the onboard NICs, so it can't see their link state. A blank here is not evidence either way.
- `console com2` (Serial over LAN) showed nothing. Proxmox doesn't enable a serial console by default and SOL wasn't enabled in the BIOS, so there was nothing to show.

At this point I had narrowed it to three candidates:

1. A physical-layer fault (cable, switch port, or NIC port)
2. Interface renaming after an update, leaving `vmbr0` pointed at a name that no longer existed
3. A NIC hardware failure

### 4. Confirming the fault

With a monitor and keyboard on the server, I logged in and checked link state:

```sh
ip -br link
```

```text
eno1     DOWN   <NO-CARRIER,BROADCAST,MULTICAST,UP>
eno2     DOWN   <BROADCAST,MULTICAST>
eno3     DOWN   <BROADCAST,MULTICAST>
eno4     DOWN   <BROADCAST,MULTICAST>
vmbr0    UP     <BROADCAST,MULTICAST,UP,LOWER_UP>
tailscale0 UNKNOWN <POINTOPOINT,MULTICAST,NOARP,UP,LOWER_UP>
```
*(abridged; MACs and veth interfaces removed)*

This was clear:

- **`eno1` was administratively `UP` but had `NO-CARRIER`.** Linux had brought the port up and was waiting for a link partner that never appeared. That is a layer 1 problem.
- **The interfaces still had their usual names**, which ruled out the renaming theory.
- **`vmbr0` showed `UP`, which was misleading.** A Linux bridge stays up as long as any member port is up, and the containers' virtual interfaces kept it up even with no physical uplink.
- **`tailscale0` was up.** Tailscale itself was fine. It just had no path off the box.

### 5. Isolating the failed component

I changed one variable at a time:

1. The `eno1` link LED was dark, and so was the matching switch port.
2. I moved **the same cable** to `eno2`, staying on **the same switch port**, and brought it up:

```sh
ip link set eno2 up
ethtool eno2 | grep -i "link detected"   # Link detected: yes
```

`eno2` linked immediately, and the LEDs lit on both ends. Same cable, same switch port, different NIC port. That isolated the fault to `eno1`.

## Resolution

Bringing `eno2` up isn't enough by itself. The host IP lives on `vmbr0`, and `eno2` wasn't a member of the bridge yet.

First I tested the fix without touching the config:

```sh
ip link set eno2 master vmbr0
ping -c3 10.0.10.1
```

The gateway answered, so I made the change permanent:

```sh
cp /etc/network/interfaces /etc/network/interfaces.bak
nano /etc/network/interfaces
```

```diff
 auto vmbr0
 iface vmbr0 inet static
         address 10.0.10.10/24
         gateway 10.0.10.1
-        bridge-ports eno1
+        bridge-ports eno2
         bridge-stp off
         bridge-fd 0
```

```sh
ifreload -a
ip -br addr show vmbr0
```

Proxmox uses ifupdown2, so `ifreload -a` applies the change live without a reboot. Tailscale and the Cloudflare Tunnels reconnected on their own within a couple of minutes, and every service came back without being restarted.

One side effect to know about: a Linux bridge takes its MAC address from its member port, so `vmbr0`'s MAC changed to `eno2`'s. The host IP is static, so nothing broke. But any DHCP reservation or firewall rule keyed to the old MAC would need updating.

## Root cause

Earlier in the summer, flooding in Texas caused a major power surge at the site. The same event killed the Ethernet port on a mini PC at that location. Neither the switch nor the Ethernet runs had surge protection.

The pattern fits Ethernet-borne surge damage. On both devices only the Ethernet port failed while everything else kept working. A surge often degrades a PHY instead of killing it outright, and the part fails weeks later. That also explains why the System Event Log had nothing to say: there was no event at the time of the outage, just a weakened port finally giving out.

## What I changed afterward

- [x] **Monitoring stack.** Prometheus, Grafana, and Alertmanager now watch host health and service uptime, with alerts going to my self-hosted ntfy.
- [x] **Off-site dead man's switch.** The host checks in to Healthchecks.io on a schedule. If the host, its network, or the local monitoring stack goes down, the missed check-in raises an alert from outside my network. Monitoring that runs on the host it watches can't report that host going offline.
- [x] **Ethernet surge protection.** The Ethernet run now passes through the surge-protected network ports on the UPS the server was already on.
- [ ] **Serial over LAN.** Enable SOL in the BIOS and a serial console in GRUB, so `console com2` gives me a working console over iDRAC SSH, with no browser or certificate involved.
- [ ] **Check the remaining ports.** Confirm `eno2` negotiated 1000 Mb/s full duplex and test `eno3` and `eno4` to see how far the damage spread on the rNDC. The rNDC is a cheap, field-replaceable daughter card if it ever needs replacing.

## Lessons learned

- **With a dedicated iDRAC port, iDRAC reachability tells you nothing about host networking.** That independence is what makes out-of-band access useful, and it's also why the server looked healthy from every angle I could check remotely.
- **Read the error, not just the result.** `No route to host` from a ping is an ARP failure, not a timeout, and that moved the investigation from "is the OS hung?" to "is there a link at all?"
- **Bridge state can mislead.** `vmbr0` showed `UP` the whole time because virtual interfaces kept it up. The physical member port is what matters.
- **Swap one variable at a time.** Moving the same cable on the same switch port to a different NIC port isolated the fault in one step.
- **Surge damage can show up late.** A port that survives a surge can still fail weeks afterward, with nothing in the logs to connect the two.
