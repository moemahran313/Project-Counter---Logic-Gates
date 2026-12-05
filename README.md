# 0–100 Digital Counter (Logic Gates PCB)

A standalone hardware digital counter on a printed circuit board (PCB) that counts **up or down from 0 to 100** across **three 7-segment displays**, built strictly with discrete digital logic ICs and passive components—**no microcontroller (such as an Arduino) or firmware required**.

---

## Overview

This project demonstrates classic synchronous/asynchronous digital design in real hardware:
- **Range:** `000` to `100` across three decimal digits (Hundreds, Tens, Units).
- **Direction Control:** Switchable **UP** and **DOWN** counting.
- **Display Output:** Three 7-segment LED displays driven through BCD-to-7-segment decoders.
- **Pure Logic Architecture:** Relies on flip-flops/counters, combinational logic gates, clock/debouncing circuitry, and boundary detection (`000` and `100` clamps/rollovers).

---

## System Architecture

1. **Clock & Input Conditioning**
   - Generates a clean clock pulse (via a debounced manual push-button for single-step pulses and/or a free-running astable clock such as a 555 timer).
   - Debounces **UP / DOWN** direction and **RESET** switches so mechanical contact bounce does not cause double-counts.

2. **Decade Counting Stages (Units, Tens, Hundreds)**
   - **Units (MOD-10):** Counts `0–9` in BCD and triggers a carry/borrow pulse when rolling over (`9 -> 0` while counting up, or `0 -> 9` while counting down).
   - **Tens (MOD-10):** Advances or decrements on carry/borrow pulses from the units stage (`0–9`).
   - **Hundreds (MOD-2 / Clamped at `1`):** Supports reaching `100` (`1` on the hundreds digit, `0` on tens, `0` on units).

3. **0–100 Boundary Logic**
   - Uses logic gates (AND/NAND/NOR/OR) to detect `100` when counting up and `000` when counting down.
   - Prevents unwanted wrap-around past `100` or below `0` (or optionally resets/holds state depending on your gate configuration).

4. **Display Decoding & Drive**
   - Converts 4-bit BCD lines from each stage into 7-segment cathode/anode drive signals (`a`–`g`) with current-limiting resistors sized for safe LED brightness.

---

## Bill of Materials (Typical Hardware)

Adjust part numbers to match your exact logic family (`74HC` / `74LS` / `CD4000` CMOS) and display type (Common Cathode vs. Common Anode):

| Subsystem | Typical Components | Notes |
| :--- | :--- | :--- |
| **Clock & Debounce** | 555 timer IC, tactile push buttons, RC debounce networks, SPDT toggle switch (UP/DOWN) | Supports step-by-step and continuous counting |
| **BCD Counters** | Decade up/down counters (e.g., `74HC192` / `74LS192` or `CD4510`) | Cascaded for Units, Tens, and Hundreds |
| **Boundary & Control Gates** | Quad 2-input NAND/AND/OR/XOR gates (`74HC00`, `74HC08`, `74HC32`, `74HC86`) | Detects `000` / `100` limits and direction gating |
| **7-Segment Decoders** | BCD-to-7-segment decoder/drivers (e.g., `74HC4511` or `74LS47`) | Match active-high/active-low outputs to display type |
| **Displays & Passives** | 3× 7-segment LED displays, current-limiting resistors (e.g., `220 Ω`–`470 Ω`), `100 nF` decoupling capacitors per IC | Place decoupling caps right next to `VCC`/`GND` pins |
| **Power & PCB** | Regulated `5V` DC supply (or battery pack + regulator), barrel jack / terminal block, custom 2-layer PCB | Add test points for `CLK`, `UP/DOWN`, `RST`, and `BCD` lines |

---

## PCB Layout & Assembly Tips

- **Decoupling Capacitors:** Place a `100 nF` ceramic capacitor close to the power pins of every logic IC to suppress switching spikes during simultaneous transitions.
- **Trace Routing:** Keep clock and carry/borrow lines short and clean; route power (`VCC`) and ground (`GND`) with wider traces or solid ground planes.
- **IC Sockets:** Use DIP sockets for logic ICs and decoder chips during initial bring-up so any damaged chip can be swapped without desoldering.
- **Display Polarity Check:** Verify whether your 7-segment modules are **Common Cathode** or **Common Anode** before routing segment resistors and decoder outputs.

---

## Bring-Up & Testing Checklist

1. **Power Rail Check:** Verify `VCC` and `GND` continuity and voltage (`5.0V` nominal) *before* inserting ICs.
2. **Reset & Initial State:** Assert `RESET` and confirm the display starts at `000` (or expected initial state).
3. **Single-Step Up Count:** Set direction to **UP**, pulse the clock slowly, and verify `000 -> 001 -> ... -> 009 -> 010 -> ... -> 099 -> 100`.
4. **Upper Limit (`100`) Verification:** Confirm counting stops or behaves as designed at `100`.
5. **Single-Step Down Count:** Switch direction to **DOWN** and verify decrementing cleanly down to `000`.

---

## Repository Structure

```text
.
├── public/          # Static assets (if web/docs/schematic previews are included)
├── src/             # Project source files / design assets
├── index.html       # Entry HTML (if applicable)
├── package.json     # Project configuration / scripts
└── README.md        # Project documentation
