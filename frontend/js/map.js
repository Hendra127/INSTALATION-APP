/**
 * Onsite v3.10.2 - Map View JavaScript
 * Interactive Indonesia Map with Address Search
 */

(function () {
  'use strict';

  // ============================================
  // Configuration
  // ============================================
  const CONFIG = {
    // Indonesia center coordinates
    defaultCenter: [-2.5, 118.0],
    defaultZoom: 5,
    minZoom: 3,
    maxZoom: 19,

    // Search debounce delay
    searchDelay: 500,

    // Nominatim API (OpenStreetMap free geocoding)
    nominatimUrl: 'https://nominatim.openstreetmap.org',

    // Tile layers
    layers: {
      street: {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
      satellite: {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: '&copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
      },
      topo: {
        url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://opentopomap.org">OpenTopoMap</a>',
      },
      dark: {
        url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
      },
    },
  };

  // ============================================
  // State
  // ============================================
  const state = {
    map: null,
    currentLayer: null,
    currentLayerName: 'street',
    searchMarker: null,
    userMarker: null,
    markers: [],
    searchTimeout: null,
    isLayerSheetOpen: false,
  };

  // ============================================
  // DOM Elements
  // ============================================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const DOM = {
    statusTime: $('#statusTime'),
    backBtn: $('#backBtn'),
    myLocationBtn: $('#myLocationBtn'),
    layerBtn: $('#layerBtn'),
    searchInput: $('#searchInput'),
    searchClear: $('#searchClear'),
    searchResults: $('#searchResults'),
    searchResultsList: $('#searchResultsList'),
    mapLoading: $('#mapLoading'),
    locationCard: $('#locationCard'),
    locationTitle: $('#locationTitle'),
    locationSubtitle: $('#locationSubtitle'),
    locationCoords: $('#locationCoords'),
    locationAddress: $('#locationAddress'),
    locationCardClose: $('#locationCardClose'),
    btnNavigate: $('#btnNavigate'),
    btnShare: $('#btnShare'),
    layerSheet: $('#layerSheet'),
    layerOverlay: $('#layerOverlay'),
    snackbar: $('#snackbar'),
    snackbarText: $('#snackbarText'),
    snackbarAction: $('#snackbarAction'),
  };

  // ============================================
  // Map Initialization
  // ============================================
  function initMap() {
    // Create map
    state.map = L.map('map', {
      center: CONFIG.defaultCenter,
      zoom: CONFIG.defaultZoom,
      minZoom: CONFIG.minZoom,
      maxZoom: CONFIG.maxZoom,
      zoomControl: false,
      attributionControl: true,
    });

    // Add default street layer
    setMapLayer('street');

    // Add zoom control to bottom-right
    L.control.zoom({
      position: 'bottomright',
    }).addTo(state.map);

    // Map events
    state.map.on('click', onMapClick);

    // Map loaded
    state.map.whenReady(() => {
      setTimeout(() => {
        DOM.mapLoading.classList.add('hidden');
      }, 800);
    });

    // Add sample markers for Indonesian cities
    addIndonesianMarkers();
  }

  function setMapLayer(layerName) {
    const layerConfig = CONFIG.layers[layerName];
    if (!layerConfig) return;

    if (state.currentLayer) {
      state.map.removeLayer(state.currentLayer);
    }

    state.currentLayer = L.tileLayer(layerConfig.url, {
      attribution: layerConfig.attribution,
      maxZoom: CONFIG.maxZoom,
    }).addTo(state.map);

    state.currentLayerName = layerName;

    // Update UI
    $$('.layer-option').forEach((opt) => {
      opt.classList.toggle('active', opt.dataset.layer === layerName);
    });
  }

  // ============================================
  // Indonesian City Markers
  // ============================================
  function addIndonesianMarkers() {
    const cities = [
      { name: 'Jakarta', lat: -6.2088, lng: 106.8456, type: 'capital' },
      { name: 'Surabaya', lat: -7.2575, lng: 112.7521, type: 'city' },
      { name: 'Bandung', lat: -6.9175, lng: 107.6191, type: 'city' },
      { name: 'Medan', lat: 3.5952, lng: 98.6722, type: 'city' },
      { name: 'Makassar', lat: -5.1477, lng: 119.4327, type: 'city' },
      { name: 'Semarang', lat: -6.9666, lng: 110.4196, type: 'city' },
      { name: 'Yogyakarta', lat: -7.7956, lng: 110.3695, type: 'city' },
      { name: 'Denpasar', lat: -8.6705, lng: 115.2126, type: 'city' },
      { name: 'Manado', lat: 1.4748, lng: 124.8421, type: 'city' },
      { name: 'Jayapura', lat: -2.5916, lng: 140.6690, type: 'city' },
    ];

    cities.forEach((city) => {
      const iconSize = city.type === 'capital' ? [30, 42] : [24, 36];

      const icon = L.divIcon({
        className: 'custom-marker',
        html: `
          <div style="
            width: ${iconSize[0]}px;
            height: ${iconSize[1]}px;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
          ">
            <svg viewBox="0 0 24 36" width="${iconSize[0]}" height="${iconSize[1]}">
              <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z" 
                    fill="${city.type === 'capital' ? '#D32F2F' : '#F5A623'}" />
              <circle cx="12" cy="12" r="5" fill="white" />
            </svg>
          </div>
        `,
        iconSize: iconSize,
        iconAnchor: [iconSize[0] / 2, iconSize[1]],
        popupAnchor: [0, -iconSize[1]],
      });

      const marker = L.marker([city.lat, city.lng], { icon })
        .addTo(state.map)
        .bindPopup(
          `<div class="popup-content">
            <p class="popup-title">${city.name}</p>
            <p class="popup-address">${city.type === 'capital' ? 'Ibukota Indonesia' : 'Kota Besar'}</p>
          </div>`,
          { className: 'custom-popup', maxWidth: 250 }
        );

      marker.on('click', () => {
        showLocationCard(city.name, city.type === 'capital' ? 'Ibukota Indonesia' : 'Kota Besar', city.lat, city.lng);
      });

      state.markers.push(marker);
    });
  }

  // ============================================
  // Map Click Handler
  // ============================================
  function onMapClick(e) {
    const { lat, lng } = e.latlng;
    placeSearchMarker(lat, lng);
    reverseGeocode(lat, lng);
  }

  function placeSearchMarker(lat, lng) {
    if (state.searchMarker) {
      state.map.removeLayer(state.searchMarker);
    }

    const icon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="position: relative; width: 36px; height: 48px; display: flex; align-items: center; justify-content: center;">
          <svg viewBox="0 0 24 36" width="36" height="48">
            <path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 24 12 24s12-15 12-24C24 5.4 18.6 0 12 0z" fill="#EF5350">
              <animate attributeName="opacity" values="1;0.7;1" dur="2s" repeatCount="indefinite" />
            </path>
            <circle cx="12" cy="12" r="5" fill="white" />
          </svg>
          <div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:40px; height:40px; border-radius:50%; background:rgba(239,83,80,0.2); animation: markerPulseAnim 2s infinite;"></div>
        </div>
      `,
      iconSize: [36, 48],
      iconAnchor: [18, 48],
      popupAnchor: [0, -48],
    });

    state.searchMarker = L.marker([lat, lng], { icon }).addTo(state.map);
  }

  // ============================================
  // Geocoding (Nominatim - OpenStreetMap)
  // ============================================
  async function searchAddress(query) {
    if (!query || query.trim().length < 2) {
      hideSearchResults();
      return;
    }

    showSearchLoading();

    try {
      const url = `${CONFIG.nominatimUrl}/search?format=json&q=${encodeURIComponent(query)}&countrycodes=id&limit=8&addressdetails=1&accept-language=id`;
      
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'OnsiteApp/3.10.2',
        },
      });

      if (!res.ok) throw new Error('Search failed');

      const results = await res.json();
      renderSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
      showSearchNoResult('Gagal mencari. Periksa koneksi internet.');
    }
  }

  async function reverseGeocode(lat, lng) {
    try {
      const url = `${CONFIG.nominatimUrl}/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=id`;

      const res = await fetch(url, {
        headers: {
          'User-Agent': 'OnsiteApp/3.10.2',
        },
      });

      if (!res.ok) throw new Error('Reverse geocode failed');

      const result = await res.json();

      if (result && result.display_name) {
        const name = result.name || result.address?.city || result.address?.county || 'Lokasi Terpilih';
        const subtitle = getAddressSubtitle(result.address);
        showLocationCard(name, subtitle, lat, lng, result.display_name);
      } else {
        showLocationCard('Lokasi Terpilih', 'Titik di peta', lat, lng, `${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
    } catch (error) {
      showLocationCard('Lokasi Terpilih', 'Koordinat', lat, lng);
    }
  }

  function getAddressSubtitle(address) {
    if (!address) return '-';
    const parts = [];
    if (address.suburb) parts.push(address.suburb);
    if (address.city || address.town || address.village) parts.push(address.city || address.town || address.village);
    if (address.state) parts.push(address.state);
    return parts.join(', ') || '-';
  }

  // ============================================
  // Search UI
  // ============================================
  function renderSearchResults(results) {
    if (!results || results.length === 0) {
      showSearchNoResult('Tidak ada hasil ditemukan');
      return;
    }

    let html = '';
    results.forEach((r, i) => {
      const name = r.name || r.display_name.split(',')[0];
      const address = r.display_name;
      const type = getLocationType(r.type, r.class);

      html += `
        <div class="search-result-item" data-index="${i}" data-lat="${r.lat}" data-lon="${r.lon}" data-name="${escapeAttr(name)}" data-address="${escapeAttr(address)}">
          <div class="search-result-icon">
            <span class="material-icons">${type.icon}</span>
          </div>
          <div class="search-result-info">
            <p class="search-result-name">${escapeHtml(name)}</p>
            <p class="search-result-address">${escapeHtml(address)}</p>
          </div>
        </div>
      `;
    });

    DOM.searchResultsList.innerHTML = html;
    DOM.searchResults.classList.remove('hidden');

    // Attach click handlers
    $$('.search-result-item').forEach((item) => {
      item.addEventListener('click', () => {
        const lat = parseFloat(item.dataset.lat);
        const lon = parseFloat(item.dataset.lon);
        const name = item.dataset.name;
        const address = item.dataset.address;

        goToLocation(lat, lon, name, address);
      });
    });
  }

  function getLocationType(type, cls) {
    const types = {
      city: { icon: 'location_city' },
      town: { icon: 'location_city' },
      village: { icon: 'holiday_village' },
      suburb: { icon: 'house' },
      road: { icon: 'add_road' },
      building: { icon: 'business' },
      amenity: { icon: 'place' },
    };

    return types[type] || types[cls] || { icon: 'location_on' };
  }

  function showSearchLoading() {
    DOM.searchResultsList.innerHTML = `
      <div class="search-loading">
        <div class="spinner"></div>
        <span>Mencari lokasi...</span>
      </div>
    `;
    DOM.searchResults.classList.remove('hidden');
  }

  function showSearchNoResult(message) {
    DOM.searchResultsList.innerHTML = `
      <div class="search-no-result">
        <span class="material-icons">search_off</span>
        <p>${message}</p>
      </div>
    `;
    DOM.searchResults.classList.remove('hidden');
  }

  function hideSearchResults() {
    DOM.searchResults.classList.add('hidden');
  }

  // ============================================
  // Go To Location
  // ============================================
  function goToLocation(lat, lng, name, address) {
    // Close search results
    hideSearchResults();
    DOM.searchInput.value = name;
    DOM.searchClear.classList.remove('hidden');

    // Fly to location
    state.map.flyTo([lat, lng], 15, {
      duration: 1.5,
    });

    // Place marker
    placeSearchMarker(lat, lng);

    // Show location card
    const subtitle = address ? address.split(',').slice(1, 3).join(',').trim() : '-';
    showLocationCard(name, subtitle, lat, lng, address);
  }

  // ============================================
  // Location Card
  // ============================================
  function showLocationCard(name, subtitle, lat, lng, fullAddress) {
    DOM.locationTitle.textContent = name || 'Lokasi Terpilih';
    DOM.locationSubtitle.textContent = subtitle || '-';
    DOM.locationCoords.textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    DOM.locationAddress.textContent = fullAddress || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    DOM.locationCard.classList.remove('hidden');
  }

  function hideLocationCard() {
    DOM.locationCard.classList.add('hidden');
    if (state.searchMarker) {
      state.map.removeLayer(state.searchMarker);
      state.searchMarker = null;
    }
  }

  // ============================================
  // User Location
  // ============================================
  function getUserLocation() {
    if (!navigator.geolocation) {
      showSnackbar('Geolocation tidak didukung browser ini.');
      return;
    }

    showSnackbar('📍 Mengakses lokasi...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        state.map.flyTo([lat, lng], 16, { duration: 1.5 });

        // User location marker (blue dot)
        if (state.userMarker) {
          state.map.removeLayer(state.userMarker);
        }

        const icon = L.divIcon({
          className: 'user-location-marker',
          html: `
            <div style="position:relative; width:24px; height:24px;">
              <div style="position:absolute; inset:0; background:rgba(66,133,244,0.2); border-radius:50%; animation: markerPulseAnim 2s infinite;"></div>
              <div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); width:14px; height:14px; background:#4285F4; border:3px solid white; border-radius:50%; box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        state.userMarker = L.marker([lat, lng], { icon }).addTo(state.map);
        showSnackbar('📍 Lokasi Anda ditemukan!');
        reverseGeocode(lat, lng);
      },
      (err) => {
        console.error('Geolocation error:', err);
        let msg = '⚠️ Gagal mendapatkan lokasi.';
        if (err.code === 1) msg = '⚠️ Izin lokasi ditolak.';
        if (err.code === 3) msg = '⚠️ Waktu akses lokasi habis.';
        showSnackbar(msg);
      },
      {
        enableHighAccuracy: false, // More compatible on mobile/IP connections
        timeout: 15000,
        maximumAge: 0
      }
    );
  }

  // ============================================
  // Layer Sheet
  // ============================================
  function toggleLayerSheet(open) {
    state.isLayerSheetOpen = open;
    DOM.layerSheet.classList.toggle('active', open);
    DOM.layerOverlay.classList.toggle('active', open);
  }

  // ============================================
  // Snackbar
  // ============================================
  let snackbarTimeout = null;

  function showSnackbar(message, duration = 3000) {
    DOM.snackbarText.textContent = message;
    DOM.snackbar.classList.add('active');

    if (snackbarTimeout) clearTimeout(snackbarTimeout);
    snackbarTimeout = setTimeout(() => {
      DOM.snackbar.classList.remove('active');
    }, duration);
  }

  // ============================================
  // Utilities
  // ============================================
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str || ''));
    return div.innerHTML;
  }

  function escapeAttr(str) {
    return (str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function updateStatusTime() {
    const now = new Date();
    const h = now.getHours().toString().padStart(2, '0');
    const m = now.getMinutes().toString().padStart(2, '0');
    DOM.statusTime.textContent = `${h}.${m}`;
  }

  // ============================================
  // Event Listeners
  // ============================================
  function initEventListeners() {
    // Back button
    DOM.backBtn.addEventListener('click', () => {
      window.location.href = '/';
    });

    // My Location
    DOM.myLocationBtn.addEventListener('click', getUserLocation);

    // Layer selector
    DOM.layerBtn.addEventListener('click', () => toggleLayerSheet(true));
    DOM.layerOverlay.addEventListener('click', () => toggleLayerSheet(false));

    $$('.layer-option').forEach((opt) => {
      opt.addEventListener('click', () => {
        setMapLayer(opt.dataset.layer);
        toggleLayerSheet(false);
        showSnackbar(`Peta diubah ke ${opt.querySelector('span').textContent}`);
      });
    });

    // Search input
    DOM.searchInput.addEventListener(
      'input',
      debounce((e) => {
        const query = e.target.value.trim();
        DOM.searchClear.classList.toggle('hidden', query.length === 0);

        if (query.length >= 2) {
          searchAddress(query);
        } else {
          hideSearchResults();
        }
      }, CONFIG.searchDelay)
    );

    DOM.searchInput.addEventListener('focus', () => {
      const query = DOM.searchInput.value.trim();
      if (query.length >= 2) {
        searchAddress(query);
      }
    });

    // Search clear
    DOM.searchClear.addEventListener('click', () => {
      DOM.searchInput.value = '';
      DOM.searchClear.classList.add('hidden');
      hideSearchResults();
      DOM.searchInput.focus();
    });

    // Close search results when clicking outside
    document.addEventListener('click', (e) => {
      const container = $('#searchContainer');
      if (!container.contains(e.target)) {
        hideSearchResults();
      }
    });

    // Location card close
    DOM.locationCardClose.addEventListener('click', hideLocationCard);

    // Navigate button
    DOM.btnNavigate.addEventListener('click', () => {
      const coords = DOM.locationCoords.textContent;
      const [lat, lng] = coords.split(',').map((s) => s.trim());
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
    });

    // Share button
    DOM.btnShare.addEventListener('click', () => {
      const coords = DOM.locationCoords.textContent;
      const name = DOM.locationTitle.textContent;
      const text = `${name}\n${coords}\nhttps://www.google.com/maps?q=${coords.replace(/\s/g, '')}`;

      if (navigator.share) {
        navigator.share({
          title: name,
          text: text,
        });
      } else {
        navigator.clipboard.writeText(text).then(() => {
          showSnackbar('📋 Link lokasi disalin!');
        });
      }
    });

    // Snackbar dismiss
    DOM.snackbarAction.addEventListener('click', () => {
      DOM.snackbar.classList.remove('active');
    });

    // Keyboard: ESC to close layer sheet
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.isLayerSheetOpen) toggleLayerSheet(false);
        hideSearchResults();
      }
    });
  }

  // ============================================
  // CSS Animation Keyframes (inline for pulse)
  // ============================================
  function addAnimationStyles() {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes markerPulseAnim {
        0% { transform: scale(1); opacity: 1; }
        100% { transform: scale(2.5); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  // ============================================
  // Initialize
  // ============================================
  function init() {
    updateStatusTime();
    setInterval(updateStatusTime, 30000);

    addAnimationStyles();
    initMap();
    initEventListeners();

    // Check for parameters in URL
    const urlParams = new URLSearchParams(window.location.search);
    const locate = urlParams.get('locate') === 'true';
    const taskId = urlParams.get('taskId');
    const lat = urlParams.get('lat');
    const lng = urlParams.get('lng');

    if (locate) {
      setTimeout(() => getUserLocation(), 1000);
    } else if (taskId) {
       // We need to wait for tasks to load
       setTimeout(() => {
          const marker = markers.get(taskId);
          if (marker) {
            map.setView(marker.getLatLng(), 15);
            marker.openPopup();
          } else if (lat && lng) {
            map.setView([parseFloat(lat), parseFloat(lng)], 15);
          }
       }, 1000);
    } else if (lat && lng) {
       map.setView([parseFloat(lat), parseFloat(lng)], 12);
    }

    console.log('🗺️ Onsite Map View initialized');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
