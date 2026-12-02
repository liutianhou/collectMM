import React from 'react';
import type { RoomTheme } from '../game/types';

interface RoomBackdropProps {
  theme: RoomTheme;
  isClean?: boolean;
}

const INK = '#5A3D26';

/**
 * Hand-drawn pastel comic room interiors matching the cozy sunlit aesthetic of 疯狂收杂物.
 */
export const RoomBackdrop: React.FC<RoomBackdropProps> = React.memo(({ theme, isClean = false }) => {
  return (
    <svg
      viewBox="0 0 420 560"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {theme === 'living_room' && <LivingRoomScene />}
      {theme === 'bedroom' && <BedroomScene />}
      {theme === 'study' && <StudyScene />}
      {theme === 'atelier' && <AtelierScene />}
      {theme === 'loft' && <LoftScene />}

      {/* Subtle sunlit sparkles when the entire room is spotless */}
      {isClean && (
        <g opacity="0.9">
          <path d="M120 260 L124 270 L134 274 L124 278 L120 288 L116 278 L106 274 L116 270 Z" fill="#FFE066" stroke="#C88B14" strokeWidth="1.4" />
          <path d="M298 190 L301 198 L309 201 L301 204 L298 212 L295 204 L287 201 L295 198 Z" fill="#FFE066" stroke="#C88B14" strokeWidth="1.4" />
          <path d="M240 420 L244 430 L254 434 L244 438 L240 448 L236 438 L226 434 L236 430 Z" fill="#FFE066" stroke="#C88B14" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
});

RoomBackdrop.displayName = 'RoomBackdrop';

function LivingRoomScene() {
  return (
    <g>
      {/* Cream sunlit wall */}
      <rect x="0" y="0" width="420" height="285" fill="#FFF7DF" />
      {/* Subtle diagonal morning sunlight shaft */}
      <polygon points="0,0 185,0 320,285 95,285" fill="#FFFDF4" opacity="0.55" />

      {/* Pale warm wooden plank floor */}
      <rect x="0" y="275" width="420" height="285" fill="#F4E2C2" />
      <line x1="0" y1="275" x2="420" y2="275" stroke={INK} strokeWidth="2.5" />
      {/* Floor plank lines */}
      <g stroke="#DFC49A" strokeWidth="1.5" opacity="0.8">
        <line x1="0" y1="312" x2="420" y2="312" />
        <line x1="0" y1="354" x2="420" y2="354" />
        <line x1="0" y1="398" x2="420" y2="398" />
        <line x1="0" y1="444" x2="420" y2="444" />
        <line x1="0" y1="492" x2="420" y2="492" />
        <line x1="0" y1="538" x2="420" y2="538" />
        <line x1="95" y1="275" x2="65" y2="560" />
        <line x1="210" y1="275" x2="210" y2="560" />
        <line x1="325" y1="275" x2="355" y2="560" />
      </g>

      {/* Left Sunny Window & Curtain */}
      <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
        <rect x="-8" y="18" width="66" height="175" rx="4" fill="#D9F0F8" />
        <rect x="-8" y="18" width="66" height="175" rx="4" fill="none" stroke="#C58B55" strokeWidth="8" />
        <line x1="22" y1="22" x2="22" y2="190" stroke="#C58B55" strokeWidth="5" />
        <line x1="-6" y1="106" x2="56" y2="106" stroke="#C58B55" strokeWidth="5" />
        {/* Soft curtain */}
        <path d="M52 14 C64 78 60 155 72 220 L40 220 C35 155 42 78 36 14 Z" fill="#DDE8C8" />
      </g>

      {/* Tall Standing Floor Lamp behind sofa */}
      <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <line x1="158" y1="90" x2="158" y2="262" stroke="#B68049" strokeWidth="5" />
        <line x1="158" y1="90" x2="158" y2="262" stroke={INK} strokeWidth="1.6" />
        <path d="M126 92 L138 48 H178 L190 92 Z" fill="#F7DC94" />
        <ellipse cx="158" cy="92" rx="32" ry="6" fill="#E8BE65" />
      </g>

      {/* Cozy Mustard-Yellow 3-Seat Sofa (matches reference screenshot!) */}
      <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        {/* Sofa back */}
        <path
          d="M110 175 C110 144 134 128 168 128 H378 C406 128 424 146 424 176 V278 H110 Z"
          fill="#F5CE78"
        />
        {/* Sofa seat deck & cushions */}
        <path
          d="M95 215 C95 196 116 188 142 192 L418 228 V305 C418 318 404 324 388 322 L112 282 C98 280 92 268 92 252 Z"
          fill="#F9DA8E"
        />
        {/* Left rounded armrest */}
        <path
          d="M84 202 C84 178 106 170 124 180 C138 188 136 218 128 242 L116 286 C100 284 82 272 82 252 Z"
          fill="#EEBE5E"
        />
        {/* Cushion seam lines */}
        <path d="M244 134 V206" stroke="#C59238" strokeWidth="2" />
        <path d="M238 208 L216 284" stroke="#C59238" strokeWidth="2" />
        {/* Wooden sofa feet */}
        <rect x="112" y="282" width="12" height="16" rx="3" fill="#A96E3C" />
        <rect x="374" y="318" width="12" height="16" rx="3" fill="#A96E3C" />
      </g>

      {/* Wooden Coffee Table on left-center */}
      <g stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Table legs */}
        <rect x="28" y="346" width="14" height="66" rx="3" fill="#B88149" />
        <rect x="172" y="368" width="14" height="66" rx="3" fill="#B88149" />
        <rect x="232" y="330" width="12" height="58" rx="3" fill="#A6703B" />
        {/* Tabletop surface */}
        <polygon points="8,318 112,280 258,318 178,376" fill="#E3B375" />
        {/* Front apron edge */}
        <polygon points="8,318 178,376 178,390 8,332" fill="#C99253" />
        <polygon points="178,376 258,318 258,332 178,390" fill="#B88149" />
      </g>

      {/* Mint-Green Armchair on lower-right */}
      <g stroke={INK} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Legs */}
        <rect x="256" y="420" width="12" height="52" rx="3" fill="#B5804B" />
        <rect x="358" y="440" width="12" height="52" rx="3" fill="#B5804B" />
        {/* Mint backrest & seat */}
        <rect x="268" y="338" width="118" height="74" rx="16" fill="#A6C8A0" />
        <polygon points="244,404 352,386 402,418 308,448" fill="#B9D8B3" />
        {/* Wooden armrest frame */}
        <path d="M244 378 L314 396 L314 446" fill="none" stroke="#C79258" strokeWidth="8" />
        <path d="M244 378 L314 396 L314 446" fill="none" stroke={INK} strokeWidth="2.2" />
      </g>

      {/* Cozy woven rug under coffee table */}
      <ellipse cx="195" cy="482" rx="140" ry="52" fill="#FAF0D7" stroke="#D7BE94" strokeWidth="2.5" opacity="0.65" />
    </g>
  );
}

function BedroomScene() {
  return (
    <g>
      <rect x="0" y="0" width="420" height="275" fill="#FDF3E1" />
      <rect x="0" y="275" width="420" height="285" fill="#EEDAC0" />
      <line x1="0" y1="275" x2="420" y2="275" stroke={INK} strokeWidth="2.5" />

      {/* Floor planks */}
      <g stroke="#D9BF9A" strokeWidth="1.5" opacity="0.75">
        <line x1="0" y1="325" x2="420" y2="325" />
        <line x1="0" y1="380" x2="420" y2="380" />
        <line x1="0" y1="435" x2="420" y2="435" />
        <line x1="0" y1="490" x2="420" y2="490" />
      </g>

      {/* Window with warm curtain */}
      <g stroke={INK} strokeWidth="2.4">
        <rect x="24" y="28" width="96" height="122" rx="6" fill="#D8EFF8" />
        <line x1="72" y1="28" x2="72" y2="150" stroke="#C48B54" strokeWidth="4" />
        <line x1="24" y1="88" x2="120" y2="88" stroke="#C48B54" strokeWidth="4" />
      </g>

      {/* Nightstand left */}
      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
        <rect x="18" y="218" width="84" height="96" rx="8" fill="#D59E65" />
        <rect x="28" y="232" width="64" height="32" rx="4" fill="#E6B67D" />
        <circle cx="60" cy="248" r="3.5" fill="#7D4C25" />
        {/* Bedside lamp */}
        <rect x="52" y="196" width="16" height="22" rx="4" fill="#F2E6CE" />
        <path d="M36 196 L46 164 H74 L84 196 Z" fill="#F8D27C" />
      </g>

      {/* Cozy Wide Bed with Coral-Peach Duvet */}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        {/* Wooden headboard */}
        <rect x="122" y="128" width="276" height="92" rx="14" fill="#C4884E" />
        {/* Fluffy pillows */}
        <rect x="142" y="156" width="106" height="52" rx="18" fill="#FFFBF2" />
        <rect x="262" y="156" width="106" height="52" rx="18" fill="#FFFBF2" />
        {/* Mattress & Duvet */}
        <path d="M112 204 H404 L416 356 C416 372 402 380 386 380 H126 C108 380 96 370 98 354 Z" fill="#F4B299" />
        {/* Folded cream sheet edge */}
        <path d="M112 204 H404 L407 242 H109 Z" fill="#FAF4E4" />
        {/* Soft stripes on duvet */}
        <line x1="106" y1="285" x2="410" y2="285" stroke="#E4967B" strokeWidth="4" />
        <line x1="102" y1="332" x2="413" y2="332" stroke="#E4967B" strokeWidth="4" />
      </g>

      {/* Soft round pastel rug on bedroom floor */}
      <ellipse cx="210" cy="466" rx="164" ry="64" fill="#DCE9D4" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="210" cy="466" rx="134" ry="48" fill="#EEF5E8" stroke="#A6C198" strokeWidth="2" />
    </g>
  );
}

function StudyScene() {
  return (
    <g>
      <rect x="0" y="0" width="420" height="270" fill="#F7F2E3" />
      <rect x="0" y="270" width="420" height="290" fill="#EBD7B7" />
      <line x1="0" y1="270" x2="420" y2="270" stroke={INK} strokeWidth="2.5" />

      {/* Tall Bookshelf on left */}
      <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
        <rect x="14" y="42" width="102" height="240" rx="6" fill="#C48952" />
        <rect x="24" y="56" width="82" height="62" fill="#8C5930" />
        <rect x="24" y="130" width="82" height="62" fill="#8C5930" />
        <rect x="24" y="204" width="82" height="62" fill="#8C5930" />
      </g>

      {/* Wide Oak Writing Desk */}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <rect x="134" y="220" width="16" height="128" fill="#A9703C" />
        <rect x="378" y="220" width="16" height="128" fill="#A9703C" />
        <polygon points="118,176 406,176 416,254 106,254" fill="#E2B072" />
        <rect x="106" y="254" width="310" height="16" rx="3" fill="#C48B50" />
      </g>

      {/* Sage Study Swivel Chair */}
      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
        <rect x="194" y="286" width="112" height="84" rx="18" fill="#9BBF9E" />
        <ellipse cx="250" cy="382" rx="66" ry="26" fill="#B1D1B3" />
        <line x1="250" y1="408" x2="250" y2="444" stroke="#6E6359" strokeWidth="6" />
        <line x1="212" y1="444" x2="288" y2="444" stroke="#6E6359" strokeWidth="5" />
      </g>

      {/* Woven Study Carpet */}
      <rect x="44" y="410" width="332" height="126" rx="18" fill="#F5E5C8" stroke="#C59D6D" strokeWidth="2.5" />
    </g>
  );
}

function AtelierScene() {
  return (
    <g>
      {/* Sage-cream craft studio wall */}
      <rect x="0" y="0" width="420" height="268" fill="#F4F7E9" />
      {/* Checkerboard warm cream studio floor */}
      <rect x="0" y="268" width="420" height="292" fill="#F2E4CC" />
      <line x1="0" y1="268" x2="420" y2="268" stroke={INK} strokeWidth="2.5" />
      <g fill="#E7D4B5" opacity="0.65">
        <rect x="0" y="270" width="70" height="58" />
        <rect x="140" y="270" width="70" height="58" />
        <rect x="280" y="270" width="70" height="58" />
        <rect x="70" y="328" width="70" height="58" />
        <rect x="210" y="328" width="70" height="58" />
        <rect x="350" y="328" width="70" height="58" />
        <rect x="0" y="386" width="70" height="58" />
        <rect x="140" y="386" width="70" height="58" />
        <rect x="280" y="386" width="70" height="58" />
        <rect x="70" y="444" width="70" height="58" />
        <rect x="210" y="444" width="70" height="58" />
        <rect x="350" y="444" width="70" height="58" />
      </g>

      {/* Wall pegboard & hanging shelves */}
      <g stroke={INK} strokeWidth="2.3" strokeLinejoin="round">
        <rect x="26" y="46" width="144" height="106" rx="8" fill="#E9CFA2" />
        <rect x="220" y="68" width="166" height="16" rx="4" fill="#C99255" />
        <rect x="236" y="128" width="142" height="16" rx="4" fill="#C99255" />
        {/* Potted plant on shelf */}
        <path d="M336 46 C332 30 348 24 352 44 C358 28 370 36 360 48 Z" fill="#77B479" />
        <path d="M336 46 H364 L359 68 H341 Z" fill="#D97C54" />
      </g>

      {/* Wide Craft / Cafe Worktable */}
      <g stroke={INK} strokeWidth="2.6" strokeLinejoin="round">
        <rect x="36" y="246" width="16" height="118" rx="3" fill="#B57E47" />
        <rect x="368" y="246" width="16" height="118" rx="3" fill="#B57E47" />
        <polygon points="20,192 400,192 412,262 8,262" fill="#E8BD82" />
        <rect x="8" y="262" width="404" height="18" rx="4" fill="#CE9758" />
      </g>

      {/* Two round wooden craft stools */}
      <g stroke={INK} strokeWidth="2.4" strokeLinejoin="round">
        <rect x="88" y="346" width="10" height="62" rx="3" fill="#A96E3C" />
        <rect x="132" y="346" width="10" height="62" rx="3" fill="#A96E3C" />
        <ellipse cx="115" cy="346" rx="38" ry="15" fill="#F2CA85" />

        <rect x="280" y="352" width="10" height="62" rx="3" fill="#A96E3C" />
        <rect x="324" y="352" width="10" height="62" rx="3" fill="#A96E3C" />
        <ellipse cx="307" cy="352" rx="38" ry="15" fill="#A8CFB4" />
      </g>

      {/* Soft cream oval mat */}
      <ellipse cx="210" cy="486" rx="158" ry="48" fill="#FFF9EC" stroke="#D5BC94" strokeWidth="2.4" opacity="0.78" />
    </g>
  );
}

function LoftScene() {
  return (
    <g>
      {/* Warm honey-timber attic wall with slanted roof beam */}
      <rect x="0" y="0" width="420" height="274" fill="#FCF0D7" />
      <polygon points="0,0 420,0 420,92 0,136" fill="#E9C78E" stroke={INK} strokeWidth="2.4" />
      {/* Cozy arched skylight window */}
      <g stroke={INK} strokeWidth="2.4">
        <path d="M148 164 V92 C148 56 272 56 272 92 V164 Z" fill="#D5EEF8" />
        <line x1="210" y1="66" x2="210" y2="164" stroke="#B97D45" strokeWidth="4.5" />
        <line x1="148" y1="118" x2="272" y2="118" stroke="#B97D45" strokeWidth="4.5" />
      </g>

      {/* Warm chestnut plank floor */}
      <rect x="0" y="274" width="420" height="286" fill="#E8CEA6" />
      <line x1="0" y1="274" x2="420" y2="274" stroke={INK} strokeWidth="2.5" />
      <g stroke="#D1B284" strokeWidth="1.5" opacity="0.85">
        <line x1="0" y1="316" x2="420" y2="316" />
        <line x1="0" y1="362" x2="420" y2="362" />
        <line x1="0" y1="410" x2="420" y2="410" />
        <line x1="0" y1="460" x2="420" y2="460" />
        <line x1="0" y1="510" x2="420" y2="510" />
      </g>

      {/* Cozy window bench & crates */}
      <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
        <rect x="52" y="196" width="316" height="86" rx="10" fill="#D89E63" />
        <rect x="64" y="182" width="292" height="28" rx="10" fill="#A6C8B6" />
        <rect x="76" y="224" width="82" height="44" rx="4" fill="#E9B87E" />
        <rect x="169" y="224" width="82" height="44" rx="4" fill="#E9B87E" />
        <rect x="262" y="224" width="82" height="44" rx="4" fill="#E9B87E" />
      </g>

      {/* Plush terracotta woven rug */}
      <rect x="38" y="330" width="344" height="178" rx="28" fill="#F2C8A2" stroke={INK} strokeWidth="2.5" />
      <rect x="56" y="348" width="308" height="142" rx="20" fill="#F8DEC3" stroke="#D29562" strokeWidth="2" />
    </g>
  );
}
