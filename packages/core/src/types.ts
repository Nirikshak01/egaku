export type GradType = 'linear' | 'radial';

export interface GradStop {
  color: string;
  offset: string;
}

export interface DefGradNode {
  kind: 'def_grad';
  id: string;
  gradType: GradType;
  /** Raw coordinate tokens (may be normalized 0..1, percentages like "50%", or pixel coords) */
  rawCoords: string[];
  /** Numeric coordinate values */
  coords: number[];
  stops: GradStop[];
}

export type PatternType = 'dots' | 'grid' | 'lines' | 'diag' | 'cross';

export interface DefPatternNode {
  kind: 'def_pattern';
  id: string;
  width: number;
  height: number;
  patternType: PatternType;
  color?: string;
  op?: number;
}

export type FilterType = 'glow' | 'shadow' | 'blur';

export interface DefFilterNode {
  kind: 'def_filter';
  id: string;
  filterType: FilterType;
  blur: number;
  dx?: number;
  dy?: number;
  color?: string;
  op?: number;
}

export interface DefGlowNode {
  kind: 'def_glow';
  id: string;
  blurRadius: number;
  color: string;
}

export interface DefClipNode {
  kind: 'def_clip';
  id: string;
  children: SceneNode[];
}

export type DefNode = DefGradNode | DefPatternNode | DefFilterNode | DefGlowNode | DefClipNode;

export type AnimType = 'draw' | 'pulse' | 'float' | 'spin' | 'fade';
export type BlendMode = 'multiply' | 'screen' | 'overlay' | 'soft-light';

export interface CommonStyleProps {
  id?: string;
  name?: string;
  rot?: number;
  hidden?: boolean;
  lineIndex?: number;
  fill?: string;
  fillOp?: number;
  stroke?: string;
  strokeOp?: number;
  sw?: number;
  op?: number;
  filter?: string;
  clip?: string;
  blend?: BlendMode;
  anim?: AnimType;
  transform?: string;
}

export interface RectNode extends CommonStyleProps {
  kind: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
  ry?: number;
}

export interface CircleNode extends CommonStyleProps {
  kind: 'circle';
  cx: number;
  cy: number;
  r: number;
}

export interface EllipseNode extends CommonStyleProps {
  kind: 'ellipse';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface LineNode extends CommonStyleProps {
  kind: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cap?: 'round' | 'butt' | 'square';
  dash?: string;
}

export interface PolygonNode extends CommonStyleProps {
  kind: 'polygon';
  points: string;
}

export interface PolylineNode extends CommonStyleProps {
  kind: 'polyline';
  points: string;
  cap?: 'round' | 'butt' | 'square';
  join?: 'round' | 'miter' | 'bevel';
  dash?: string;
}

export interface PathNode extends CommonStyleProps {
  kind: 'path';
  d: string;
  cap?: 'round' | 'butt' | 'square';
  join?: 'round' | 'miter' | 'bevel';
  dash?: string;
}

export interface TextNode extends CommonStyleProps {
  kind: 'text';
  x: number;
  y: number;
  content: string;
  font?: string;
  size?: number;
  weight?: number | string;
  anchor?: 'start' | 'middle' | 'end';
  valign?: 'top' | 'middle' | 'bottom';
  maxw?: number;
  tracking?: number;
  leading?: number;
}

export interface TextArcNode extends CommonStyleProps {
  kind: 'text_arc';
  cx: number;
  cy: number;
  r: number;
  content: string;
  pos?: 'top' | 'bottom';
  start?: number;
  font?: string;
  size?: number;
  weight?: number | string;
  tracking?: number;
}

export interface IconNode extends CommonStyleProps {
  kind: 'icon';
  iconName: string;
  x: number;
  y: number;
  size: number;
  color?: string;
}

export interface PillNode extends CommonStyleProps {
  kind: 'pill';
  x: number;
  y: number;
  label: string;
  bg?: string;
  color?: string;
  size?: number;
  font?: string;
  weight?: number | string;
  px?: number;
  py?: number;
  rx?: number;
  icon?: string;
}

export interface ButtonNode extends CommonStyleProps {
  kind: 'button';
  x: number;
  y: number;
  label: string;
  bg?: string;
  color?: string;
  size?: number;
  font?: string;
  weight?: number | string;
  px?: number;
  py?: number;
  rx?: number;
  icon?: string;
  glow?: boolean;
}

export interface StarNode extends CommonStyleProps {
  kind: 'star';
  cx: number;
  cy: number;
  rOuter: number;
  rInner: number;
  points: number;
}

export interface BarcodeNode extends CommonStyleProps {
  kind: 'barcode';
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  seed?: number;
}

export interface FrameNode extends CommonStyleProps {
  kind: 'frame';
  x: number;
  y: number;
  w: number;
  h: number;
  frameStyle?: 'corners' | 'full' | 'crosshairs' | 'dashed';
  color?: string;
  size?: number;
}

export interface CardNode extends CommonStyleProps {
  kind: 'card';
  x: number;
  y: number;
  w: number;
  h: number;
  bg?: string;
  rx?: number;
  blur?: boolean;
}

export interface MeshBgNode extends CommonStyleProps {
  kind: 'mesh_bg';
  colors: string[];
  bg?: string;
}

export interface DividerNode extends CommonStyleProps {
  kind: 'divider';
  x: number;
  y: number;
  w: number;
  divStyle?: 'solid' | 'dashed' | 'double' | 'diamond';
  color?: string;
}

export interface ImageNode extends CommonStyleProps {
  kind: 'image';
  x: number;
  y: number;
  w: number;
  h: number;
  src: string;
  fit?: 'contain' | 'cover' | 'fill';
  rx?: number;
}

export interface UseNode extends CommonStyleProps {
  kind: 'use';
  href: string;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
}

export interface GroupNode {
  kind: 'group';
  id: string;
  name?: string;
  rot?: number;
  hidden?: boolean;
  lineIndex?: number;
  opacity?: number;
  transform?: string;
  clip?: string;
  filter?: string;
  blend?: BlendMode;
  anim?: AnimType;
  children: SceneNode[];
}

export interface MirrorGroupNode {
  kind: 'mirror_x';
  id: string;
  name?: string;
  rot?: number;
  hidden?: boolean;
  lineIndex?: number;
  axisX: number;
  opacity?: number;
  transform?: string;
  clip?: string;
  filter?: string;
  blend?: BlendMode;
  anim?: AnimType;
  children: SceneNode[];
}

export type SceneNode =
  | RectNode
  | CircleNode
  | EllipseNode
  | LineNode
  | PolygonNode
  | PolylineNode
  | PathNode
  | TextNode
  | TextArcNode
  | IconNode
  | PillNode
  | ButtonNode
  | StarNode
  | BarcodeNode
  | FrameNode
  | CardNode
  | MeshBgNode
  | DividerNode
  | ImageNode
  | UseNode
  | GroupNode
  | MirrorGroupNode;

export type AssetRegistry = Record<string, string>;

export interface CanvasInfo {
  width: number;
  height: number;
  bgHex?: string;
}

export interface ParseDiagnostic {
  line: number;
  message: string;
  raw: string;
}

export interface OpenUIAst {
  canvas: CanvasInfo;
  defs: DefNode[];
  nodes: SceneNode[];
  lineCount: number;
  primitiveCount: number;
  diagnostics: ParseDiagnostic[];
}

export interface ParseOptions {
  final?: boolean;
}

export interface TokenMetrics {
  openuiChars: number;
  openuiLines: number;
  openuiTokens: number;
  svgChars: number;
  svgLines: number;
  svgTokens: number;
  savedTokens: number;
  savingsPercent: number;
  compressionRatio: number;
}
