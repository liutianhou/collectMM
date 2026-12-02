import React from 'react';

interface ClutterArtworkProps {
  variantId: string;
  className?: string;
}

const INK = '#452C1B';

/**
 * Hand-drawn comic-outlined SVG illustrations for 45+ everyday clutter items across 11 categories,
 * matched directly to the warm storybook cartoon style of 疯狂收杂物.
 */
export const ClutterArtwork: React.FC<ClutterArtworkProps> = React.memo(({ variantId, className = 'w-full h-full' }) => {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {renderVariant(variantId)}
    </svg>
  );
});

ClutterArtwork.displayName = 'ClutterArtwork';

function renderVariant(v: string): React.ReactNode {
  switch (v) {
    /* ================= HANDBAGS (手提包) ================= */
    case 'bag_blue_flap': // Brown & sky-blue messenger bag (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 30 C24 10 56 10 58 30" fill="none" stroke="#69B3D6" strokeWidth="5.5" />
          <path d="M22 30 C24 10 56 10 58 30" fill="none" stroke={INK} strokeWidth="2.4" />
          <rect x="12" y="28" width="56" height="40" rx="10" fill="#7D5A44" />
          <path d="M12 34 C12 28 17 26 23 26 H57 C63 26 68 28 68 34 L62 49 C52 54 28 54 18 49 Z" fill="#6BB8DB" />
          <rect x="35" y="46" width="10" height="10" rx="3" fill="#F2C85B" />
        </g>
      );

    case 'bag_black_chain': // Dark espresso/black purse with gold chain strap (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 32 C22 10 58 10 60 32" fill="none" stroke="#E5B64C" strokeWidth="4.5" strokeDasharray="5 3" />
          <path d="M12 34 C12 29 17 26 24 26 H56 C63 26 68 29 68 34 L65 62 C64 66 60 68 54 68 H26 C20 68 16 66 15 62 Z" fill="#3D2B24" />
          <path d="M14 34 L40 50 L66 34" fill="#523C33" />
          <circle cx="40" cy="49" r="4.5" fill="#F0C451" />
        </g>
      );

    case 'bag_red_pouch': // Sporty crimson clutch/handbag (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 26 C26 14 54 14 54 26" fill="none" stroke="#A63737" strokeWidth="5" />
          <path d="M26 26 C26 14 54 14 54 26" fill="none" stroke={INK} strokeWidth="2.2" />
          <rect x="12" y="26" width="56" height="40" rx="14" fill="#C44943" />
          <path d="M18 39 H62" stroke="#F4D7B0" strokeWidth="2.6" />
          <rect x="31" y="34" width="18" height="10" rx="4" fill="#8C2B27" />
        </g>
      );

    case 'bag_cream_tote': // Warm canvas tote bag
      return (
        <g stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 28 C26 10 54 10 54 28" fill="none" stroke="#C9874E" strokeWidth="5" />
          <path d="M26 28 C26 10 54 10 54 28" fill="none" stroke={INK} strokeWidth="2.2" />
          <path d="M16 26 H64 L60 68 C60 70 57 72 54 72 H26 C23 72 20 70 20 68 Z" fill="#F7EBD2" />
          <rect x="26" y="42" width="28" height="18" rx="4" fill="#D99B5F" />
          <path d="M16 33 H64" stroke="#D99B5F" strokeWidth="3" />
        </g>
      );

    /* ================= THERMOS FLASKS (热水瓶) ================= */
    case 'thermos_sakura': // Pink cherry-blossom thermos (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="28" y="8" width="24" height="12" rx="4" fill="#E88AA0" />
          <rect x="24" y="20" width="32" height="52" rx="9" fill="#FAD2DC" />
          {/* Handle */}
          <path d="M56 30 H64 C67 30 68 33 68 38 V52 C68 56 66 58 62 58 H56" fill="none" stroke="#E88AA0" strokeWidth="4.5" />
          <path d="M56 30 H64 C67 30 68 33 68 38 V52 C68 56 66 58 62 58 H56" fill="none" stroke={INK} strokeWidth="2.2" />
          {/* Sakura flower */}
          <circle cx="40" cy="45" r="7.5" fill="#F28FA8" strokeWidth="2" />
          <circle cx="40" cy="45" r="2.6" fill="#FFE694" stroke="none" />
          <path d="M29 28 V64" stroke="#FFF4F7" strokeWidth="2.4" />
        </g>
      );

    case 'thermos_sage': // Sage-green & cream thermos (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="29" y="8" width="22" height="11" rx="4" fill="#5D8768" />
          <path d="M25 26 C25 21 29 19 34 19 H46 C51 19 55 21 55 26 V66 C55 70 52 72 48 72 H32 C28 72 25 70 25 66 Z" fill="#F2EFE2" />
          <rect x="25" y="34" width="30" height="24" fill="#89B390" />
          <path d="M30 24 V66" stroke="#FFFFFF" strokeWidth="2.2" />
        </g>
      );

    case 'thermos_silver': // Silver metallic vacuum flask with black cap (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="28" y="8" width="24" height="13" rx="3" fill="#3B3A3D" />
          <rect x="24" y="21" width="32" height="51" rx="7" fill="#CED5DC" />
          <rect x="24" y="59" width="32" height="13" rx="4" fill="#3B3A3D" />
          <path d="M31 26 V54" stroke="#FFFFFF" strokeWidth="3.2" />
          <path d="M38 26 V54" stroke="#EEF2F6" strokeWidth="1.8" />
        </g>
      );

    case 'thermos_tulip': // Vintage red tulip thermos flask (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="29" y="8" width="22" height="10" rx="3" fill="#C94A4A" />
          <path d="M23 26 C23 21 28 18 33 18 H47 C52 18 57 21 57 26 V64 C57 69 53 72 48 72 H32 C27 72 23 69 23 64 Z" fill="#FAF0DA" />
          <rect x="23" y="20" width="34" height="11" rx="3" fill="#D45750" />
          <rect x="23" y="61" width="34" height="11" rx="3" fill="#D45750" />
          {/* Cute red tulip */}
          <path d="M40 55 V44" stroke="#538D52" strokeWidth="2.4" />
          <path d="M34 39 C34 45 46 45 46 39 L43 35 L40 39 L37 35 Z" fill="#D94A44" strokeWidth="1.8" />
        </g>
      );

    case 'thermos_plaid': // Brown checkered vintage water flask (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="30" y="9" width="20" height="11" rx="3" fill="#7D4F30" />
          <rect x="22" y="20" width="36" height="50" rx="10" fill="#F2E2C4" />
          <path d="M22 34 H58 M22 50 H58 M34 20 V70 M46 20 V70" stroke="#9C653D" strokeWidth="3.2" />
          <rect x="22" y="20" width="36" height="50" rx="10" fill="none" />
        </g>
      );

    /* ================= INSTRUMENTS (乐器) ================= */
    case 'guitar_green': // Avocado green acoustic guitar (from reference!)
    case 'guitar_yellow': // Sunny yellow acoustic guitar (from reference!)
    case 'guitar_red': { // Vintage red acoustic guitar (from reference!)
      const bodyFill = v === 'guitar_green' ? '#70B85A' : v === 'guitar_yellow' ? '#EBC654' : '#D9584C';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {/* Neck & headstock */}
          <rect x="35" y="6" width="10" height="10" rx="2" fill="#8C5932" />
          <rect x="37" y="16" width="6" height="25" fill="#B57B48" />
          {/* Acoustic figure-8 body */}
          <path
            d="M27 40 C20 40 19 49 24 53 C17 57 18 72 30 74 H50 C62 72 63 57 56 53 C61 49 60 40 53 40 Z"
            fill={bodyFill}
          />
          <circle cx="40" cy="52" r="5.5" fill="#4A2D19" />
          <rect x="32" y="63" width="16" height="4" rx="1.5" fill="#5E381E" />
          <line x1="40" y1="16" x2="40" y2="63" stroke="#FFF4D8" strokeWidth="1.2" />
        </g>
      );
    }

    case 'violin_brown': // Wooden violin (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="37" y="7" width="6" height="26" rx="2" fill="#59351C" />
          <path
            d="M28 33 C20 34 20 45 26 49 C18 54 19 71 31 73 H49 C61 71 62 54 54 49 C60 45 60 34 52 33 Z"
            fill="#B86B34"
          />
          <path d="M33 49 C31 53 31 57 33 60" stroke={INK} strokeWidth="2" />
          <path d="M47 49 C49 53 49 57 47 60" stroke={INK} strokeWidth="2" />
          <polygon points="36,64 44,64 42,73 38,73" fill="#3D2212" />
          <line x1="40" y1="12" x2="40" y2="64" stroke="#F7DEC0" strokeWidth="1.3" />
        </g>
      );

    case 'mini_keyboard': // Mini piano synthesizer keyboard (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="20" width="68" height="42" rx="6" fill="#3D3D40" />
          <rect x="11" y="34" width="58" height="23" rx="2" fill="#FFFDF7" />
          {/* Piano key lines */}
          <path d="M19 34 V57 M27 34 V57 M35 34 V57 M43 34 V57 M51 34 V57 M59 34 V57" stroke={INK} strokeWidth="1.8" />
          {/* Black keys */}
          <rect x="16" y="34" width="5" height="13" fill="#2A2829" stroke="none" />
          <rect x="24" y="34" width="5" height="13" fill="#2A2829" stroke="none" />
          <rect x="40" y="34" width="5" height="13" fill="#2A2829" stroke="none" />
          <rect x="48" y="34" width="5" height="13" fill="#2A2829" stroke="none" />
          <rect x="56" y="34" width="5" height="13" fill="#2A2829" stroke="none" />
          {/* Control knobs */}
          <circle cx="17" cy="27" r="3" fill="#E86252" strokeWidth="1.5" />
          <circle cx="27" cy="27" r="3" fill="#F2C451" strokeWidth="1.5" />
          <rect x="40" y="24" width="24" height="6" rx="2" fill="#78B4C4" strokeWidth="1.5" />
        </g>
      );

    /* ================= PLUSH TOYS (毛绒玩偶) ================= */
    case 'plush_bear': // Classic tan teddy bear (from reference!)
    case 'plush_peach_bear': {
      const fur = v === 'plush_bear' ? '#DCAB7C' : '#F4CA92';
      const belly = v === 'plush_bear' ? '#F5DEC0' : '#FFF1D6';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="19" r="7.5" fill={fur} />
          <circle cx="56" cy="19" r="7.5" fill={fur} />
          <ellipse cx="40" cy="54" rx="17" ry="16" fill={fur} />
          <ellipse cx="40" cy="55" rx="10" ry="9" fill={belly} strokeWidth="1.8" />
          <circle cx="21" cy="50" r="6.5" fill={fur} />
          <circle cx="59" cy="50" r="6.5" fill={fur} />
          <circle cx="40" cy="31" r="15" fill={fur} />
          <ellipse cx="40" cy="35" rx="6.5" ry="5" fill={belly} stroke="none" />
          <ellipse cx="40" cy="33" rx="3" ry="2" fill={INK} stroke="none" />
          <circle cx="33" cy="29" r="2.2" fill={INK} stroke="none" />
          <circle cx="47" cy="29" r="2.2" fill={INK} stroke="none" />
        </g>
      );
    }

    case 'plush_bunny': // White lop/upright plush bunny (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="32" cy="18" rx="6" ry="14" transform="rotate(-14 32 18)" fill="#FFFDF8" />
          <ellipse cx="46" cy="18" rx="6" ry="14" transform="rotate(14 46 18)" fill="#FFFDF8" />
          <ellipse cx="32" cy="19" rx="2.8" ry="8" transform="rotate(-14 32 19)" fill="#F9C6D0" stroke="none" />
          <ellipse cx="46" cy="19" rx="2.8" ry="8" transform="rotate(14 46 19)" fill="#F9C6D0" stroke="none" />
          <ellipse cx="38" cy="52" rx="24" ry="15" fill="#FFFDF8" />
          <circle cx="52" cy="40" r="14" fill="#FFFDF8" />
          <circle cx="15" cy="49" r="6" fill="#FFFDF8" />
          <circle cx="48" cy="38" r="2.1" fill={INK} stroke="none" />
          <circle cx="58" cy="38" r="2.1" fill={INK} stroke="none" />
          <circle cx="53" cy="41.5" r="2" fill="#F28A9E" stroke="none" />
        </g>
      );

    case 'plush_sleep_bear': // Cozy caramel bear with bow
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="24" cy="22" r="7" fill="#C48654" />
          <circle cx="56" cy="22" r="7" fill="#C48654" />
          <ellipse cx="40" cy="54" rx="18" ry="15" fill="#C48654" />
          <circle cx="40" cy="32" r="14.5" fill="#CF915E" />
          <path d="M32 30 C34 32 36 32 37 30" strokeWidth="2.2" />
          <path d="M43 30 C45 32 47 32 48 30" strokeWidth="2.2" />
          <ellipse cx="40" cy="35" rx="3" ry="2.2" fill={INK} stroke="none" />
          <path d="M33 45 L40 48 L33 51 Z M47 45 L40 48 L47 51 Z" fill="#E05A47" strokeWidth="1.8" />
        </g>
      );

    /* ================= DRINK CANS (饮料罐) ================= */
    case 'can_cola': // Red COLA can (from reference!)
    case 'can_grape': // Purple GRAPE can (from reference!)
    case 'can_ginger': // Green GINGER can (from reference!)
    case 'can_citrus': { // Blue CITRUS can (from reference!)
      const color =
        v === 'can_cola' ? '#D94B43' : v === 'can_grape' ? '#9B72C4' : v === 'can_ginger' ? '#5DAA68' : '#58A2D4';
      const stripe =
        v === 'can_cola' ? '#FFF6EA' : v === 'can_grape' ? '#EEDDFF' : v === 'can_ginger' ? '#E4F7DF' : '#FFF1B8';
      return (
        <g stroke={INK} strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="13" width="36" height="54" rx="8" fill={color} />
          <ellipse cx="40" cy="14" rx="16" ry="4.5" fill="#E4E7EB" />
          <ellipse cx="40" cy="14" rx="5" ry="2" fill="#9AA3AD" strokeWidth="1.6" />
          <rect x="22" y="30" width="36" height="20" fill={stripe} />
          <circle cx="40" cy="40" r="6" fill={color} strokeWidth="1.8" />
          <path d="M28 21 V60" stroke="#FFFFFF" strokeWidth="2.2" opacity="0.7" />
        </g>
      );
    }

    /* ================= GLASSES (眼镜) ================= */
    case 'glasses_blue': // Blue-framed eyeglasses (from reference!)
    case 'glasses_pink': {
      const frame = v === 'glasses_blue' ? '#4C82C4' : '#E06C88';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 36 L22 22 M68 36 L58 22" stroke={frame} strokeWidth="4" />
          <rect x="10" y="33" width="25" height="20" rx="6" fill="#DFF2FA" stroke={frame} strokeWidth="4.5" />
          <rect x="45" y="33" width="25" height="20" rx="6" fill="#DFF2FA" stroke={frame} strokeWidth="4.5" />
          <rect x="10" y="33" width="25" height="20" rx="6" fill="none" stroke={INK} strokeWidth="2" />
          <rect x="45" y="33" width="25" height="20" rx="6" fill="none" stroke={INK} strokeWidth="2" />
          <path d="M35 41 H45" stroke={INK} strokeWidth="3" />
          <path d="M15 39 L21 47 M50 39 L56 47" stroke="#FFFFFF" strokeWidth="2.2" />
        </g>
      );
    }

    case 'glasses_round': // Retro wire round glasses (from reference!)
    case 'glasses_sun': {
      const lens = v === 'glasses_sun' ? '#70503A' : '#EEF7FA';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 38 L24 22 M66 38 L56 22" stroke="#B88E46" strokeWidth="3" />
          <circle cx="24" cy="44" r="12" fill={lens} />
          <circle cx="56" cy="44" r="12" fill={lens} />
          <path d="M36 44 H44" strokeWidth="2.8" />
          <path d="M19 39 L24 44 M51 39 L56 44" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
        </g>
      );
    }

    /* ================= KEYS (钥匙串) ================= */
    case 'keys_green': // Mint-green key tag & keys (from reference!)
    case 'keys_brass':
    case 'keys_blue':
    case 'keys_red': {
      const tagColor =
        v === 'keys_green' ? '#72C27A' : v === 'keys_brass' ? '#F0BE48' : v === 'keys_blue' ? '#63A8D6' : '#E05E54';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="26" cy="28" r="10" fill="none" stroke="#B5BDC4" strokeWidth="4" />
          <circle cx="26" cy="28" r="10" fill="none" stroke={INK} strokeWidth="2" />
          {/* Key 1 */}
          <path d="M33 33 L62 54 L56 61 L51 57 L47 61 L42 56 L29 41 Z" fill="#D5DCE0" />
          {/* Key 2 */}
          <path d="M27 38 L44 66 L36 69 L32 63 L27 65 L22 40 Z" fill="#E8BE54" />
          {/* Colored charm tag */}
          <rect x="34" y="16" width="24" height="16" rx="6" transform="rotate(-14 46 24)" fill={tagColor} />
        </g>
      );
    }

    /* ================= SNACKS (零食袋) ================= */
    case 'snack_popcorn': // Yellow POPCORN bag (from reference!)
    case 'snack_corn':
    case 'snack_nuts':
    case 'snack_cookie': {
      const bagFill =
        v === 'snack_popcorn' ? '#F9E18B' : v === 'snack_corn' ? '#F5D06B' : v === 'snack_nuts' ? '#EB9654' : '#F6B4C4';
      const emblem =
        v === 'snack_popcorn' ? '#FFF8DB' : v === 'snack_corn' ? '#7BB863' : v === 'snack_nuts' ? '#C44B3A' : '#E35B78';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 14 L24 18 L30 14 L36 18 L42 14 L48 18 L54 14 L62 18 L60 66 L54 70 L48 66 L42 70 L36 66 L30 70 L24 66 L18 68 Z" fill={bagFill} />
          <rect x="24" y="28" width="32" height="24" rx="6" fill="#FFFDF6" />
          <circle cx="40" cy="40" r="7" fill={emblem} strokeWidth="2" />
          <path d="M25 22 H55" stroke={INK} strokeWidth="2" opacity="0.5" />
        </g>
      );
    }

    /* ================= BOOKS & MAGAZINES (书本杂志) ================= */
    case 'book_botany': // Monstera leaf magazine (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="14" y="12" width="52" height="58" rx="4" fill="#FAF6EB" />
          <rect x="14" y="12" width="9" height="58" rx="2" fill="#77A376" />
          {/* Botanical leaf */}
          <path d="M44 26 C32 30 30 48 44 54 C58 48 56 30 44 26 Z" fill="#63A364" strokeWidth="2" />
          <path d="M44 28 V58" stroke="#366638" strokeWidth="2" />
          <path d="M29 20 H58" stroke={INK} strokeWidth="2.4" />
        </g>
      );

    case 'book_open': // Open spread magazine (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 22 C20 18 32 20 40 26 C48 20 60 18 72 22 V62 C60 58 48 60 40 66 C32 60 20 58 8 62 Z" fill="#FFFBF0" />
          <line x1="40" y1="26" x2="40" y2="66" stroke={INK} strokeWidth="2.4" />
          <rect x="15" y="29" width="18" height="14" rx="2" fill="#F2C272" strokeWidth="1.8" />
          <path d="M15 49 H33 M15 54 H29 M47 32 H65 M47 39 H65 M47 46 H61" stroke="#8C735B" strokeWidth="2.2" />
        </g>
      );

    case 'book_green':
    case 'book_brown': {
      const cover = v === 'book_green' ? '#6CA374' : '#B87849';
      const spine = v === 'book_green' ? '#497A51' : '#8A542D';
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="16" y="11" width="48" height="58" rx="5" fill={cover} />
          <rect x="16" y="11" width="10" height="58" rx="3" fill={spine} />
          <rect x="33" y="23" width="22" height="15" rx="2.5" fill="#FAF2DF" strokeWidth="2" />
          <path d="M37 29 H51 M37 33 H47" stroke={spine} strokeWidth="2" />
        </g>
      );
    }

    /* ================= CLOTHES & SHOES (衣物鞋袜) ================= */
    case 'clothes_jeans': // Blue jeans (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 12 H58 L62 68 H46 L40 38 L34 68 H18 Z" fill="#6884B0" />
          <path d="M22 20 H58" stroke="#48618A" strokeWidth="2.4" />
          <path d="M40 12 V28" stroke="#48618A" strokeWidth="2" />
        </g>
      );

    case 'clothes_jacket': // Caramel jacket (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 14 L10 34 L18 42 L24 34 V68 H56 V34 L62 42 L70 34 L56 14 L46 20 H34 Z" fill="#C97E44" />
          <line x1="40" y1="20" x2="40" y2="68" stroke={INK} strokeWidth="2.2" />
          <rect x="28" y="44" width="8" height="10" rx="2" fill="#A8622E" strokeWidth="1.8" />
          <rect x="44" y="44" width="8" height="10" rx="2" fill="#A8622E" strokeWidth="1.8" />
        </g>
      );

    case 'clothes_gloves': // Bright yellow knit glove (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M22 52 V28 C22 24 27 24 27 28 V36 V20 C27 16 33 16 33 20 V35 V18 C33 14 39 14 39 18 V35 V22 C39 18 45 18 45 22 V42 L53 35 C56 32 61 36 58 41 L48 56 V66 H22 Z"
            fill="#F4D35E"
          />
          <rect x="20" y="58" width="30" height="9" rx="3" fill="#E3BA3B" />
        </g>
      );

    case 'clothes_slippers': // Mint flip-flops (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="28" cy="42" rx="13" ry="26" transform="rotate(-12 28 42)" fill="#C2DEC4" />
          <path d="M20 42 L27 26 L36 40" fill="none" stroke="#6E9E75" strokeWidth="4" />
          <ellipse cx="52" cy="42" rx="13" ry="26" transform="rotate(12 52 42)" fill="#C2DEC4" />
          <path d="M44 40 L53 26 L60 42" fill="none" stroke="#6E9E75" strokeWidth="4" />
        </g>
      );

    case 'clothes_socks': // Cozy striped sock (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M26 14 H48 V44 L62 54 C66 58 64 68 54 68 H30 C24 68 22 62 24 54 L26 44 Z" fill="#FAF0DA" />
          <path d="M26 22 H48" stroke="#E06D58" strokeWidth="4" />
          <path d="M26 30 H48" stroke="#6EA875" strokeWidth="4" />
          <path d="M52 50 C57 52 60 58 58 66" stroke="#E06D58" strokeWidth="5" />
        </g>
      );

    /* ================= TECH & DESK (数码配件) ================= */
    case 'tech_keyboard': // Retro blue mechanical keyboard (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="8" y="22" width="64" height="36" rx="7" fill="#8298B5" />
          <rect x="14" y="28" width="9" height="8" rx="2" fill="#EBF2FA" strokeWidth="1.8" />
          <rect x="26" y="28" width="9" height="8" rx="2" fill="#EBF2FA" strokeWidth="1.8" />
          <rect x="38" y="28" width="9" height="8" rx="2" fill="#EBF2FA" strokeWidth="1.8" />
          <rect x="50" y="28" width="16" height="8" rx="2" fill="#F2B866" strokeWidth="1.8" />
          <rect x="14" y="41" width="12" height="8" rx="2" fill="#EBF2FA" strokeWidth="1.8" />
          <rect x="29" y="41" width="24" height="8" rx="2" fill="#EBF2FA" strokeWidth="1.8" />
          <rect x="56" y="41" width="10" height="8" rx="2" fill="#EBF2FA" strokeWidth="1.8" />
        </g>
      );

    case 'tech_mouse': // Wireless cream mouse (from reference!)
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <rect x="22" y="14" width="36" height="52" rx="18" fill="#F2EFE8" />
          <line x1="22" y1="36" x2="58" y2="36" stroke={INK} strokeWidth="2.2" />
          <line x1="40" y1="14" x2="40" y2="36" stroke={INK} strokeWidth="2.2" />
          <rect x="37" y="21" width="6" height="10" rx="3" fill="#8898A8" strokeWidth="1.8" />
        </g>
      );

    case 'tech_gamepad': // Cozy retro controller
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 34 C12 24 22 22 30 24 H50 C58 22 68 24 68 34 L70 52 C70 60 61 62 56 56 L50 48 H30 L24 56 C19 62 10 60 10 52 Z" fill="#EAE4D8" />
          <path d="M24 32 V42 M19 37 H29" stroke={INK} strokeWidth="3.5" />
          <circle cx="52" cy="34" r="3" fill="#E05A47" strokeWidth="1.6" />
          <circle cx="59" cy="40" r="3" fill="#4C92C4" strokeWidth="1.6" />
        </g>
      );

    case 'tech_headphone': // Warm pastel headphones
    default:
      return (
        <g stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 44 V36 C16 20 26 12 40 12 C54 12 64 20 64 36 V44" fill="none" stroke="#6E94B8" strokeWidth="6" />
          <path d="M16 44 V36 C16 20 26 12 40 12 C54 12 64 20 64 36 V44" fill="none" stroke={INK} strokeWidth="2.2" />
          <rect x="10" y="38" width="14" height="24" rx="6" fill="#F2C864" />
          <rect x="56" y="38" width="14" height="24" rx="6" fill="#F2C864" />
        </g>
      );
  }
}
