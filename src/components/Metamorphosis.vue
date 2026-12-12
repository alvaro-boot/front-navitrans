<template>
  <figure class="meta" role="img" aria-label="Una mariposa hace metamorfosis">
    <svg class="meta-svg" viewBox="0 0 300 210">
      <defs>
        <linearGradient id="wing-up" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#5BCEFA" />
          <stop offset="0.48" stop-color="#ffffff" />
          <stop offset="1" stop-color="#F5A9B8" />
        </linearGradient>
        <linearGradient id="wing-lo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f3d27a" />
          <stop offset="1" stop-color="#d7263d" />
        </linearGradient>
        <linearGradient id="pod-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f3d27a" />
          <stop offset="0.45" stop-color="#1f8a4c" />
          <stop offset="1" stop-color="#5BCEFA" />
        </linearGradient>
        <radialGradient id="halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stop-color="#5BCEFA" stop-opacity="0.45" />
          <stop offset="0.55" stop-color="#F5A9B8" stop-opacity="0.18" />
          <stop offset="1" stop-color="#F5A9B8" stop-opacity="0" />
        </radialGradient>
      </defs>

      <ellipse class="halo" cx="168" cy="118" rx="92" ry="70" fill="url(#halo)" />
      <path class="twig" d="M18 58 C78 34 124 78 282 42" fill="none" />

      <g class="larva">
        <ellipse cx="78" cy="86" rx="13" ry="9" />
        <ellipse cx="98" cy="80" rx="13" ry="9" />
        <ellipse cx="118" cy="86" rx="13" ry="9" />
        <ellipse cx="136" cy="79" rx="12" ry="8" />
        <circle cx="150" cy="72" r="7" />
        <circle cx="147" cy="70" r="1.2" fill="#07140f" />
        <circle cx="154" cy="70" r="1.2" fill="#07140f" />
      </g>

      <g class="pupa">
        <g class="pupa-sway">
          <path d="M168 50 V72" fill="none" />
          <path class="pod" fill="url(#pod-fill)" d="M168 72 C142 90 140 132 168 154 C196 132 194 90 168 72 Z" />
          <path class="crack" d="M168 86 L160 108 L174 122 L164 144" fill="none" />
        </g>
      </g>

      <g class="imago">
        <g class="wing wing-left">
          <path d="M168 104 C128 42 74 52 58 98 C82 122 126 114 168 106 Z" fill="url(#wing-up)" />
          <path d="M168 112 C132 132 96 158 104 180 C132 168 154 142 168 118 Z" fill="url(#wing-lo)" />
          <circle cx="104" cy="92" r="4" fill="#ffffff" opacity="0.85" />
          <circle cx="118" cy="148" r="3.2" fill="#fff8f4" opacity="0.8" />
        </g>
        <g class="wing wing-right">
          <path d="M168 104 C208 42 262 52 278 98 C254 122 210 114 168 106 Z" fill="url(#wing-up)" />
          <path d="M168 112 C204 132 240 158 232 180 C204 168 182 142 168 118 Z" fill="url(#wing-lo)" />
          <circle cx="232" cy="92" r="4" fill="#ffffff" opacity="0.85" />
          <circle cx="218" cy="148" r="3.2" fill="#fff8f4" opacity="0.8" />
        </g>
        <ellipse cx="168" cy="118" rx="4.2" ry="26" fill="#10241b" />
        <circle cx="168" cy="90" r="6" fill="#10241b" />
        <path d="M163 86 C146 66 142 54 152 46" fill="none" />
        <path d="M173 86 C190 66 194 54 184 46" fill="none" />
        <circle cx="152" cy="45" r="2.2" fill="#f3d27a" />
        <circle cx="184" cy="45" r="2.2" fill="#f3d27a" />
      </g>
    </svg>
  </figure>
</template>
