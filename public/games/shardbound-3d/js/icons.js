/**
 * Bespoke stylized vector SVG icons for ShardBound 3D modals & HUD.
 * Zero external image dependencies — crisp at any resolution.
 */

const BASE = 'viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"';

export const BLADE_ICONS = {
  wind_fang_katana: `<svg ${BASE}>
    <path d="M6 25L10.5 20.5" stroke="#92400e" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M9 18L14 23" stroke="#fde047" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M11.5 19.5C16.5 14.5 21.5 9 26.5 5.5C25.5 11.5 20.5 17 14 22Z" fill="url(#g_wf)" stroke="#fef9c3" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M6 12C9 9 13 8.5 16 10.5" stroke="#fbbf24" stroke-width="1.6" stroke-linecap="round" opacity="0.88"/>
    <path d="M19 23C22 22 25 19.5 26 16" stroke="#fde047" stroke-width="1.5" stroke-linecap="round" opacity="0.8"/>
    <defs><linearGradient id="g_wf" x1="11" y1="22" x2="26" y2="6" gradientUnits="userSpaceOnUse"><stop stop-color="#ea580c"/><stop offset="0.5" stop-color="#f59e0b"/><stop offset="1" stop-color="#fef08a"/></linearGradient></defs>
  </svg>`,

  frostbite_nodachi: `<svg ${BASE}>
    <path d="M4.5 27.5L10 22" stroke="#cbd5e1" stroke-width="2.3" stroke-linecap="round"/>
    <circle cx="11.5" cy="20.5" r="2.2" stroke="#38bdf8" stroke-width="1.6" fill="#0c4a6e"/>
    <path d="M12.5 18.8C17.5 13 22.8 7.6 28 4C26.2 10.5 21 16.2 14.4 21Z" fill="url(#g_fn)" stroke="#e0f2fe" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M18 7L18 11M16 9L20 9" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M23 19L23 23M21 21L25 21" stroke="#38bdf8" stroke-width="1.4" stroke-linecap="round"/>
    <defs><linearGradient id="g_fn" x1="12" y1="21" x2="28" y2="4" gradientUnits="userSpaceOnUse"><stop stop-color="#0284c7"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient></defs>
  </svg>`,

  crimson_cleaver: `<svg ${BASE}>
    <path d="M5.5 26.5L11 21" stroke="#78350f" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M8.5 18L14 23.5" stroke="#fbbf24" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M11 19L21 7.5L27 6L24.5 15.5L21 14.5L19 18L14 22Z" fill="url(#g_cc)" stroke="#fecaca" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M15.5 16L22.5 9.5" stroke="#fef08a" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>
    <defs><linearGradient id="g_cc" x1="11" y1="22" x2="26" y2="6" gradientUnits="userSpaceOnUse"><stop stop-color="#b91c1c"/><stop offset="1" stop-color="#fca5a5"/></linearGradient></defs>
  </svg>`,

  tempest_twin_blades: `<svg ${BASE}>
    <path d="M6 25L11 20M26 25L21 20" stroke="#a16207" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M10.5 20.5L22.5 6.5L24 10L13.5 22Z" fill="url(#g_tt)" stroke="#fef9c3" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M21.5 20.5L9.5 6.5L8 10L18.5 22Z" fill="url(#g_tt)" stroke="#fef9c3" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M16 4L14 9H17.5L15 14" stroke="#fde047" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <defs><linearGradient id="g_tt" x1="8" y1="22" x2="24" y2="7" gradientUnits="userSpaceOnUse"><stop stop-color="#ca8a04"/><stop offset="1" stop-color="#fef08a"/></linearGradient></defs>
  </svg>`,

  eclipse_greatsword: `<svg ${BASE}>
    <circle cx="19" cy="12" r="7.5" stroke="#a855f7" stroke-width="1.4" stroke-dasharray="3 2.5" opacity="0.8"/>
    <path d="M5 27L10.5 21.5" stroke="#581c87" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M8 17.5L14.5 24" stroke="#e9d5ff" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M11 19.5L23.5 6L27 5L26 9.5L14.5 22Z" fill="url(#g_eg)" stroke="#f3e8ff" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="19.5" cy="12.5" r="2.1" fill="#09090b" stroke="#e879f9" stroke-width="1.2"/>
    <defs><linearGradient id="g_eg" x1="11" y1="22" x2="27" y2="5" gradientUnits="userSpaceOnUse"><stop stop-color="#6b21a8"/><stop offset="1" stop-color="#e9d5ff"/></linearGradient></defs>
  </svg>`
};

export const BLASTER_ICONS = {
  aether_revolver: `<svg ${BASE}>
    <path d="M7 14H24V18H16L13 25H8.5L10.5 18H7V14Z" fill="#334155" stroke="#bae6fd" stroke-width="1.3" stroke-linejoin="round"/>
    <rect x="13" y="13" width="6" height="4.5" rx="1" fill="#38bdf8"/>
    <path d="M25.5 16H29" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round"/>
    <path d="M26 12.5L28 11M26 19.5L28 21" stroke="#38bdf8" stroke-width="1.4" stroke-linecap="round"/>
  </svg>`,

  burst_carbine: `<svg ${BASE}>
    <path d="M4 15H26V18.5H19L17.5 24H14L15 18.5H9L7 22H4V15Z" fill="#1e293b" stroke="#6ee7b7" stroke-width="1.3" stroke-linejoin="round"/>
    <rect x="11" y="12" width="11" height="3" rx="1" fill="#10b981"/>
    <path d="M27.5 16.5H30" stroke="#34d399" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  cryo_scattergun: `<svg ${BASE}>
    <path d="M4.5 15.5H23V20.5H13.5L10 24.5H6L8.5 19.5H4.5V15.5Z" fill="#1e3a5f" stroke="#bae6fd" stroke-width="1.3" stroke-linejoin="round"/>
    <rect x="13" y="13" width="10" height="3.2" rx="1" fill="#38bdf8"/>
    <path d="M25 14L29 11.5M25.5 17.5H29.5M25 21L29 23" stroke="#7dd3fc" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,

  helios_railcannon: `<svg ${BASE}>
    <path d="M3.5 14H25V19.5H15L12.5 24.5H8.5L10.5 19.5H3.5V14Z" fill="#451a03" stroke="#fde68a" stroke-width="1.3" stroke-linejoin="round"/>
    <rect x="8" y="15.5" width="16" height="2.4" rx="1" fill="#fbbf24"/>
    <path d="M26 16.7H30.5" stroke="#fef08a" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="26.5" cy="16.7" r="2.2" fill="#f59e0b"/>
  </svg>`,

  singularity_rifle: `<svg ${BASE}>
    <path d="M3 15.5H25V19H16L13.5 24H9.5L11.5 19H3V15.5Z" fill="#1e1b4b" stroke="#e9d5ff" stroke-width="1.3" stroke-linejoin="round"/>
    <circle cx="16.5" cy="14" r="3.4" fill="#09090b" stroke="#c084fc" stroke-width="1.6"/>
    <circle cx="16.5" cy="14" r="1.2" fill="#f5d0fe"/>
    <path d="M26 17.2H30" stroke="#d8b4fe" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`
};

export const STAT_ICONS = {
  blade: `<svg ${BASE}>
    <path d="M7 25L12 20M25 25L20 20" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M11 20.5L23.5 7L25 10L13.5 22Z" fill="#34d399" stroke="#ecfdf5" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M21 20.5L8.5 7L7 10L18.5 22Z" fill="#f87171" stroke="#fee2e2" stroke-width="1.2" stroke-linejoin="round"/>
  </svg>`,

  blaster: `<svg ${BASE}>
    <circle cx="16" cy="16" r="9.5" stroke="#38bdf8" stroke-width="2"/>
    <circle cx="16" cy="16" r="4" fill="#0ea5e9" stroke="#e0f2fe" stroke-width="1.3"/>
    <path d="M16 3V8.5M16 23.5V29M3 16H8.5M23.5 16H29" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  aether: `<svg ${BASE}>
    <polygon points="16,3.5 25.5,16 16,28.5 6.5,16" fill="url(#g_aet)" stroke="#f3e8ff" stroke-width="1.5" stroke-linejoin="round"/>
    <polygon points="16,9 20.5,16 16,23 11.5,16" fill="#ffffff" opacity="0.72"/>
    <defs><linearGradient id="g_aet" x1="7" y1="4" x2="25" y2="28" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs>
  </svg>`,

  vitality: `<svg ${BASE}>
    <path d="M16 28C16 28 6 22.5 6 13V7.5L16 4L26 7.5V13C26 22.5 16 28 16 28Z" fill="url(#g_vit)" stroke="#fecaca" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M16 10.5V20.5M11 15.5H21" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
    <defs><linearGradient id="g_vit" x1="6" y1="4" x2="26" y2="27" gradientUnits="userSpaceOnUse"><stop stop-color="#ef4444"/><stop offset="1" stop-color="#f97316"/></linearGradient></defs>
  </svg>`,

  mastery: `<svg ${BASE}>
    <path d="M16 4L19.2 11.5L27.5 12.2L21.2 17.6L23.1 25.8L16 21.4L8.9 25.8L10.8 17.6L4.5 12.2L12.8 11.5Z" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  reset: `<svg ${BASE}>
    <path d="M24 11A9 9 0 1 0 25 18" stroke="#e4e4e7" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M24 5.5V11.5H18" stroke="#e4e4e7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`
};

export const CORE_ICONS = {
  pyro: `<svg ${BASE}>
    <path d="M16 3.5C19.5 8.5 24 12 24 18.2C24 23.2 20.4 27.5 16 27.5C11.6 27.5 8 23.2 8 18.2C8 14.5 10.5 11.5 12 9.5C12.2 12.2 13.8 13 14.8 12.5C14 9 15 6 16 3.5Z" fill="#ff6b35" stroke="#ffedd5" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M16 14.5C18 17 19.5 19 19.5 21.5C19.5 23.8 18 25.5 16 25.5C14 25.5 12.5 23.8 12.5 21.5C12.5 19.5 14 17 16 14.5Z" fill="#fde047"/>
  </svg>`,

  cryo: `<svg ${BASE}>
    <path d="M16 4V28M5.6 10L26.4 22M26.4 10L5.6 22" stroke="#7dd3fc" stroke-width="2.2" stroke-linecap="round"/>
    <polygon points="16,10 21.2,13 21.2,19 16,22 10.8,19 10.8,13" fill="#0284c7" stroke="#e0f2fe" stroke-width="1.4"/>
  </svg>`,

  volt: `<svg ${BASE}>
    <polygon points="18.5,3.5 8,17.5 15.2,17.5 13,28.5 24,14 16.8,14" fill="#eab308" stroke="#fef9c3" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  gale: `<svg ${BASE}>
    <path d="M5 13H20.5C23 13 25 11.2 25 9C25 6.8 23 5 20.5 5C18.5 5 17 6.2 16.6 7.8" stroke="#34d399" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M4 18.5H23.5C26 18.5 27.5 20.2 27.5 22.3C27.5 24.4 25.8 26 23.5 26C21.6 26 20.2 24.8 19.8 23.3" stroke="#6ee7b7" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M7 23.5H15.5" stroke="#a7f3d0" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  void: `<svg ${BASE}>
    <ellipse cx="16" cy="16" rx="13" ry="5.5" transform="rotate(-24 16 16)" stroke="#d8b4fe" stroke-width="1.8"/>
    <circle cx="16" cy="16" r="6.5" fill="#1e1b4b" stroke="#c084fc" stroke-width="2"/>
    <circle cx="16" cy="16" r="2.8" fill="#09090b"/>
  </svg>`
};

const ISLAND_ACCENTS = {
  haven: { color: '#34d399', light: '#d1fae5', bg: 'rgba(52, 211, 153, 0.14)' },
  frostpeak: { color: '#38bdf8', light: '#e0f2fe', bg: 'rgba(56, 189, 248, 0.14)' },
  cinder: { color: '#f97316', light: '#ffedd5', bg: 'rgba(249, 115, 22, 0.14)' },
  eclipse: { color: '#c084fc', light: '#f3e8ff', bg: 'rgba(192, 132, 252, 0.15)' }
};

export function getQuestIcon(quest) {
  const pal = ISLAND_ACCENTS[quest.islandId] || ISLAND_ACCENTS.haven;
  const isBoss = quest.id.startsWith('boss_');
  const isParry = quest.targetType === 'parry_count';

  if (isParry) {
    return {
      bg: 'rgba(250, 204, 21, 0.14)',
      border: 'rgba(250, 204, 21, 0.45)',
      svg: `<svg ${BASE}>
        <path d="M16 4L25.5 8V15.5C25.5 22 16 28 16 28C16 28 6.5 22 6.5 15.5V8L16 4Z" fill="#eab308" fill-opacity="0.22" stroke="#fde047" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M11 20L21 10M18 9L23 7M22 13L25 12" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
      </svg>`
    };
  }

  if (isBoss) {
    return {
      bg: pal.bg,
      border: pal.color,
      svg: `<svg ${BASE}>
        <path d="M8 10L11.5 5.5L16 9L20.5 5.5L24 10L22.5 14H9.5L8 10Z" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M9.5 17C9.5 13.8 12.3 12 16 12C19.7 12 22.5 13.8 22.5 17C22.5 19.6 21 21.2 19.5 22V25H12.5V22C11 21.2 9.5 19.6 9.5 17Z" fill="${pal.color}" fill-opacity="0.28" stroke="${pal.light}" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="13.5" cy="17.5" r="1.4" fill="${pal.light}"/>
        <circle cx="18.5" cy="17.5" r="1.4" fill="${pal.light}"/>
      </svg>`
    };
  }

  return {
    bg: pal.bg,
    border: `${pal.color}77`,
    svg: `<svg ${BASE}>
      <path d="M7 25L12 20M25 25L20 20" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M11 20L23 7.5L24.5 10.5L13.5 21.5Z" fill="${pal.color}" stroke="${pal.light}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M21 20L9 7.5L7.5 10.5L18.5 21.5Z" fill="${pal.color}" stroke="${pal.light}" stroke-width="1.2" stroke-linejoin="round"/>
    </svg>`
  };
}

export const ISLAND_ICONS = {
  haven: `<svg ${BASE}>
    <path d="M5 17C8 14 24 14 27 17L22 25L16 28L10 25Z" fill="#34d399" fill-opacity="0.25" stroke="#6ee7b7" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M11 16V10M21 16V10M9 10H23M10 12.5H22" stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
  </svg>`,
  frostpeak: `<svg ${BASE}>
    <polygon points="16,4 25,21 7,21" fill="#38bdf8" fill-opacity="0.25" stroke="#bae6fd" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M7 21L16 28L25 21" stroke="#38bdf8" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,
  cinder: `<svg ${BASE}>
    <polygon points="16,5 26,21 6,21" fill="#f97316" fill-opacity="0.25" stroke="#fdba74" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M13 11L16 15L19 11" stroke="#fde047" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6 21L16 28L26 21" stroke="#f97316" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,
  eclipse: `<svg ${BASE}>
    <path d="M8 21V11L11 8L14 11V14H18V11L21 8L24 11V21Z" fill="#a855f7" fill-opacity="0.28" stroke="#e9d5ff" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M7 21L16 28L25 21" stroke="#c084fc" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,
  raid_ring: `<svg ${BASE}>
    <path d="M6 20C9 12 15 8 23 9C20 13 21 18 26 20C21 24 12 24 6 20Z" fill="#38bdf8" fill-opacity="0.26" stroke="#bae6fd" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="20.5" cy="12" r="1.4" fill="#fde047"/>
  </svg>`
};

export const UI_ICONS = {
  soundOn: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  forge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>`,
  quest: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="11" x2="12" y2="15"/><circle cx="12" cy="18" r="0.6" fill="currentColor"/></svg>`,
  altar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 19 12 12 22 5 12 12 2"/><polygon points="12 7 15.5 12 12 17 8.5 12 12 7"/></svg>`,
  daily: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/></svg>`,
  stats: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  travel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>`,
  settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  goldCoin: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none"><circle cx="8" cy="8" r="6.5" fill="#f59e0b" stroke="#fef3c7" stroke-width="1.2"/><polygon points="8,4 10.5,8 8,12 5.5,8" fill="#fef3c7"/></svg>`,
  xpSpark: `<svg viewBox="0 0 16 16" width="13" height="13" fill="none"><polygon points="8,1.5 9.8,6.2 14.5,8 9.8,9.8 8,14.5 6.2,9.8 1.5,8 6.2,6.2" fill="#38bdf8"/></svg>`,
  chest: `<svg ${BASE}><rect x="5" y="12" width="22" height="14" rx="2.5" fill="#92400e" stroke="#fbbf24" stroke-width="1.6"/><path d="M5 17H27" stroke="#fde047" stroke-width="2"/><rect x="13.5" y="14.5" width="5" height="5" rx="1" fill="#fde047"/><path d="M7 12C8 8 11.5 6.5 16 6.5C20.5 6.5 24 8 25 12" fill="#b45309" stroke="#fbbf24" stroke-width="1.6"/></svg>`,
  customize: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L5 6v6c0 5 3.5 8.5 7 10 3.5-1.5 7-5 7-10V6l-7-4z"/><path d="M8.5 10.5l3.5 1.5 3.5-1.5"/><path d="M9 14.5h6"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  flask: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v5.4L5.2 17A3 3 0 0 0 7.8 21h8.4a3 3 0 0 0 2.6-4L14 8.4V3"/><path d="M7.5 15h9" stroke="#4ade80"/></svg>`,
  tutorial: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
};
