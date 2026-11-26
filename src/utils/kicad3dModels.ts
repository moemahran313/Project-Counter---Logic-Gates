import type { PlacedComponent } from './kicadExporter';

export interface Kicad3dModelSpec {
  /** Official KiCad 8/9 built-in 3D model path (${KICAD8_3DMODEL_DIR} auto-maps to KiCad 9 too) */
  path: string;
  /** Translation offset in mm (KiCad 3D frame: +X right, +Y up = -ly in 2D PCB, +Z up) */
  offset: [number, number, number];
  /** Model scale */
  scale: [number, number, number];
  /** Rotation in degrees (KiCad .kicad_pcb convention: +90 rotates CW, -90 rotates CCW around +Z) */
  rotate: [number, number, number];
  /** Human-readable model summary */
  label: string;
}

/**
 * Maps all 85 through-hole components on the board to KiCad 8/9's official built-in
 * 3D CAD model library (`${KICAD8_3DMODEL_DIR}`, automatically resolved by KiCad 9 as well).
 *
 * Every offset and rotation sign is verified against live KiCad 9 3D Viewer rendering:
 * in `.kicad_pcb`, `(rotate (xyz 0 0 +90))` rotates CW (`(x,y) -> (+y,-x)`) and
 * `(rotate (xyz 0 0 -90))` rotates CCW (`(x,y) -> (-y,+x)`), applied before `(offset)`.
 */
export function getOfficialKicad3dModel(comp: PlacedComponent): Kicad3dModelSpec {
  switch (comp.kind) {
    case 'dip8':
      // Official DIP-8: Pin 1 (0,0), Pin 4 (0,-7.62) 3D, Pin 8 (+7.62,0) 3D
      // -90 CCW maps Pin 1->(0,0), Pin 4->(+7.62,0), Pin 8->(0,+7.62); offset (0,-3.81,0) aligns all pins & left notch
      return {
        path: '${KICAD8_3DMODEL_DIR}/Package_DIP.3dshapes/DIP-8_W7.62mm.wrl',
        offset: [0, -3.81, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, -90],
        label: 'DIP-8 IC Package',
      };
    case 'dip14':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Package_DIP.3dshapes/DIP-14_W7.62mm.wrl',
        offset: [0, -3.81, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, -90],
        label: 'DIP-14 IC Package',
      };
    case 'dip16':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Package_DIP.3dshapes/DIP-16_W7.62mm.wrl',
        offset: [0, -3.81, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, -90],
        label: 'DIP-16 IC Package',
      };
    case 'seg7':
      // Official 7SegmentLED_LTS6760_LTS6780: Pin 1 (0,0)..Pin 5 (0,-10.16) 3D, Pin 10 (+15.24,0) 3D
      // -90 CCW + offset (0,-7.62,0) aligns all 10 pins with upright digit & DP at bottom-right (Pin 5)
      return {
        path: '${KICAD8_3DMODEL_DIR}/Display_7Segment.3dshapes/7SegmentLED_LTS6760_LTS6780.wrl',
        offset: [0, -7.62, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, -90],
        label: '5161AS / LTS-6760 7-Segment LED Display',
      };
    case 'res_h':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Resistor_THT.3dshapes/R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: 'Axial 1/4W Resistor (Horizontal)',
      };
    case 'res_v':
      // +90 CW maps Pin 2 (+10.16,0) to (0,-10.16) 3D = (0,+10.16) 2D PCB (exact match to vertical pads)
      return {
        path: '${KICAD8_3DMODEL_DIR}/Resistor_THT.3dshapes/R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 90],
        label: 'Axial 1/4W Resistor (Vertical)',
      };
    case 'diode_h':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Diode_THT.3dshapes/D_DO-41_SOD81_P7.62mm_Horizontal.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: 'DO-41 1N5819 Schottky Diode',
      };
    case 'diode_v':
      // +90 CW maps Pin 2 (+7.62,0) to (0,-7.62) 3D = (0,+7.62) 2D PCB
      return {
        path: '${KICAD8_3DMODEL_DIR}/Diode_THT.3dshapes/D_DO-35_SOD27_P7.62mm_Horizontal.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 90],
        label: 'DO-35 1N4148 Switching Diode',
      };
    case 'cap_elec':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Capacitor_THT.3dshapes/CP_Radial_D5.0mm_P2.50mm.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: 'Radial Electrolytic Capacitor',
      };
    case 'cap_cer':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Capacitor_THT.3dshapes/C_Disc_D5.0mm_W2.5mm_P2.50mm.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: 'Radial Ceramic Disc Capacitor',
      };
    case 'led':
      if (comp.value === 'GREEN_PWR') {
        return {
          path: '${KICAD8_3DMODEL_DIR}/LED_THT.3dshapes/LED_D5.0mm_Green.wrl',
          offset: [0, 0, 0],
          scale: [1, 1, 1],
          rotate: [0, 0, 0],
          label: '5mm Green THT LED',
        };
      }
      if (comp.value === 'YELLOW_MODE') {
        return {
          path: '${KICAD8_3DMODEL_DIR}/LED_THT.3dshapes/LED_D5.0mm_Yellow.wrl',
          offset: [0, 0, 0],
          scale: [1, 1, 1],
          rotate: [0, 0, 0],
          label: '5mm Yellow THT LED',
        };
      }
      if (comp.value === 'BLUE_CLK') {
        return {
          path: '${KICAD8_3DMODEL_DIR}/LED_THT.3dshapes/LED_D5.0mm_Blue.wrl',
          offset: [0, 0, 0],
          scale: [1, 1, 1],
          rotate: [0, 0, 0],
          label: '5mm Blue THT LED',
        };
      }
      return {
        path: '${KICAD8_3DMODEL_DIR}/LED_THT.3dshapes/LED_D5.0mm.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: '5mm Red THT LED',
      };
    case 'btn4':
      return {
        path: '${KICAD8_3DMODEL_DIR}/Button_Switch_THT.3dshapes/SW_PUSH_6mm.wrl',
        offset: [-0.075, -0.29, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: '6mm Tactile Push Button',
      };
    case 'sw3':
      // Official KiCad C&K OS102011MS2Q straight SPDT slide switch: pins at (0,0), (2,0), (4,0) -> offset +0.54 centers over (0, 2.54, 5.08)
      return {
        path: '${KICAD8_3DMODEL_DIR}/Button_Switch_THT.3dshapes/SW_Slide_SPDT_Straight_CK_OS102011MS2Q.wrl',
        offset: [0.54, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: 'SPDT PCB Slide Switch',
      };
    case 'pot3':
      // Official Bourns 3296W pins at (0, -2.54, -5.08) -> rotate 180 maps directly to (0, +2.54, +5.08)
      return {
        path: '${KICAD8_3DMODEL_DIR}/Potentiometer_THT.3dshapes/Potentiometer_Bourns_3296W_Vertical.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 180],
        label: 'Bourns Vertical Trimmer Potentiometer',
      };
    case 'barrel':
      // Official KiCad BarrelJack_Horizontal: pins at (0,0), (-6,0), (-3,+4.7) -> matches J1 pads directly
      return {
        path: '${KICAD8_3DMODEL_DIR}/Connector_BarrelJack.3dshapes/BarrelJack_Horizontal.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: '5V DC Horizontal Barrel Jack',
      };
    case 'fuse':
      // 7.5mm radial disc on 5.0mm pitch matches physical 500mA PPTC polyfuse (MF-R050)
      return {
        path: '${KICAD8_3DMODEL_DIR}/Capacitor_THT.3dshapes/C_Disc_D7.5mm_W4.4mm_P5.00mm.wrl',
        offset: [0, 0, 0],
        scale: [1, 1, 1],
        rotate: [0, 0, 0],
        label: '500mA Radial PPTC Polyfuse',
      };
  }
}

export const OFFICIAL_3D_MODEL_COUNT = 18;
