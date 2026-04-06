/**
 * Onsite v3.10.2 - Main Application JavaScript
 * Online Service Request Management System
 */

(function () {
  'use strict';

  // ============================================
  // State Management
  // ============================================
  const state = {
    currentTab: 'progress',
    tasks: [],
    counts: { progress: 0, approval: 0, all: 0 },
    searchQuery: '',
    sortBy: 'az',
    filterPriority: 'all',
    isLoading: true,
    isSearchOpen: false,
    isDrawerOpen: false,
    isFilterOpen: false,
    isSortOpen: false,
    isModalOpen: false,
    editingTaskId: null,
    activeTask: null,
    currentPhotoTarget: null,
    currentLocation: { lat: -6.200000, lng: 106.816666 }, // Default Jakarta
    cache: {}, // In-memory cache for faster tab switching
    persistentTasks: JSON.parse(localStorage.getItem('onsite_persistent_tasks') || '[]'),
    persistentCounts: JSON.parse(localStorage.getItem('onsite_persistent_counts') || '{"progress":0,"approval":0,"all":0}'),
    currentModule: 'datasite', // 'datasite' or 'pm'
    sigPadTech: null,
    sigPadPIC: null
  };

  // ============================================
  // API Service
  // ============================================
  const API = {
    baseUrl: '/api',

    async getTasks(params = {}) {
      const query = new URLSearchParams();
      if (params.status) query.set('status', params.status);
      if (params.search) query.set('search', params.search);
      if (params.sort) query.set('sort', params.sort);

      const url = `${this.baseUrl}/tasks${query.toString() ? '?' + query : ''}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch tasks');
      return res.json();
    },

    async getTask(id) {
      const res = await fetch(`${this.baseUrl}/tasks/${id}`);
      if (!res.ok) throw new Error('Failed to fetch task');
      return res.json();
    },

    async createTask(data) {
      const res = await fetch(`${this.baseUrl}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to create task');
      }
      return res.json();
    },

    async updateTask(id, data) {
      const res = await fetch(`${this.baseUrl}/tasks/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to update task');
      }
      return res.json();
    },

    async deleteTask(id) {
      const res = await fetch(`${this.baseUrl}/tasks/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete task');
      return res.json();
    },

    async createEngineeringReport(data) {
      const res = await fetch(`${this.baseUrl}/engineering-reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Failed to save engineering report to database');
      }
      return res.json();
    },

    async getEngineeringReports() {
      const res = await fetch(`${this.baseUrl}/engineering-reports`);
      if (!res.ok) throw new Error('Failed to fetch engineering reports');
      return res.json();
    },

    async getEngineeringReport(id) {
      const res = await fetch(`${this.baseUrl}/engineering-reports/${id}`);
      if (!res.ok) throw new Error('Failed to fetch engineering report');
      return res.json();
    }
  };

  // ============================================
  // DOM Elements
  // ============================================
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const DOM = {
    // Status bar
    statusTime: $('#statusTime'),
    statusBattery: $('#statusBattery'),
    statusNetwork: $('#statusNetwork'),
    statusCellular: $('#statusCellular'),

    // Header
    backToDashboard: $('#backToDashboard'),
    menuBtn: $('#menuBtn'),
    sortBtn: $('#sortBtn'),
    filterBtn: $('#filterBtn'),
    searchBtn: $('#searchBtn'),

    // Search
    searchBar: $('#searchBar'),
    searchInput: $('#searchInput'),
    searchClose: $('#searchClose'),

    // Tabs
    tabProgress: $('#tabProgress'),
    tabApproval: $('#tabApproval'),
    tabAll: $('#tabAll'),
    tabIndicator: $('#tabIndicator'),
    countProgress: $('#countProgress'),
    countApproval: $('#countApproval'),
    countAll: $('#countAll'),

    // Content
    mainContent: $('#mainContent'),
    loadingContainer: $('#loadingContainer'),
    emptyState: $('#emptyState'),
    taskList: $('#taskList'),

    // FAB
    fabAddSite: $('#fabAddSite'),
    fabMenuBtn: $('#fabMenuBtn'),
    fabDropdownMenu: $('#fabDropdownMenu'),

    // Add Site Modal
    addSiteModal: $('#addSiteModal'),
    addSiteModalOverlay: $('#addSiteModalOverlay'),
    addSiteClose: $('#addSiteClose'),
    addSiteForm: $('#addSiteForm'),
    siteId: $('#siteId'),

    // Drawer
    drawer: $('#drawer'),
    drawerOverlay: $('#drawerOverlay'),

    // Filter Sheet
    filterSheet: $('#filterSheet'),
    filterOverlay: $('#filterOverlay'),
    filterReset: $('#filterReset'),
    filterApply: $('#filterApply'),

    // Sort Sheet
    sortSheet: $('#sortSheet'),
    sortOverlay: $('#sortOverlay'),
    sortApply: $('#sortApply'),

    // Modal Details
    taskModal: $('#taskModal'),
    taskModalOverlay: $('#taskModalOverlay'),
    settingsModal: $('#settingsModal'),
    settingsModalOverlay: $('#settingsModalOverlay'),
    settingsModalClose: $('#settingsModalClose'),
    modalClose: $('#modalClose'),
    modalBody: $('#modalBody'),

    // Report Modal
    reportModal: $('#reportModal'),
    reportModalOverlay: $('#reportModalOverlay'),
    reportModalClose: $('#reportModalClose'),
    reportDetailId: $('#reportDetailId'),
    btnFillSurvey: $('#btnFillSurvey'), // I'll add this ID in index.html next

    // Survey Modal
    surveyModal: $('#surveyModal'),
    surveyModalOverlay: $('#surveyModalOverlay'),
    surveyModalClose: $('#surveyModalClose'),
    btnOpenSNPhotos: $('#btnOpenSNPhotos'),
    btnSaveProgress: $('#btnSaveProgress'),
    btnSubmitSurvey: $('#btnSubmitSurvey'),

    // SN Photo Modal
    snPhotoModal: $('#snPhotoModal'),
    snPhotoModalOverlay: $('#snPhotoModalOverlay'),
    snPhotoModalClose: $('#snPhotoModalClose'),
    snItemsContainer: $('#snItemsContainer'),

    // Documentation Photo Modal
    docsPhotoModal: $('#docsPhotoModal'),
    docsPhotoModalOverlay: $('#docsPhotoModalOverlay'),
    docsPhotoModalClose: $('#docsPhotoModalClose'),
    photoItemsContainer: $('#photoItemsContainer'),
    btnOpenDocsPhoto: $('#btnOpenDocsPhoto'),

    // Doc Modal
    docModal: $('#docModal'),
    docModalOverlay: $('#docModalOverlay'),
    docModalClose: $('#docModalClose'),
    docItemsContainer: $('#docItemsContainer'),
    btnOpenDocs: $('#btnOpenDocs'),

    // Tech Data Modal
    techDataModal: $('#techDataModal'),
    techDataModalOverlay: $('#techDataModalOverlay'),
    techDataModalClose: $('#techDataModalClose'),
    techItemsContainer: $('#techItemsContainer'),
    btnOpenTechData: $('#btnOpenTechData'),

    // Summary elements
    summaryTechFilled: $('#summaryTechFilled'),
    summaryTechIncomplete: $('#summaryTechIncomplete'),
    summaryTechTotal: $('#summaryTechTotal'),
    summarySNFilled: $('#summarySNFilled'),
    summarySNIncomplete: $('#summarySNIncomplete'),
    summarySNTotal: $('#summarySNTotal'),
    summaryPhotoFilled: $('#summaryPhotoFilled'),
    summaryPhotoIncomplete: $('#summaryPhotoIncomplete'),
    summaryPhotoTotal: $('#summaryPhotoTotal'),
    summaryDocFilled: $('#summaryDocFilled'),
    summaryDocIncomplete: $('#summaryDocIncomplete'),
    summaryDocTotal: $('#summaryDocTotal'),

    // Camera & Watermark
    cameraInput: $('#cameraInput'),
    watermarkCanvas: $('#watermarkCanvas'),

    // Photo Review Modal
    photoReviewModal: $('#photoReviewModal'),
    photoReviewModalOverlay: $('#photoReviewModalOverlay'),
    photoReviewClose: $('#photoReviewClose'),
    photoReviewImage: $('#photoReviewImage'),
    wmLine1: $('#wmLine1'),
    wmLine2: $('#wmLine2'),
    wmLine3: $('#wmLine3'),
    wmLine4: $('#wmLine4'),
    wmLine5: $('#wmLine5'),
    wmLine6: $('#wmLine6'),
    btnRetakePhoto: $('#btnRetakePhoto'),
    btnConfirmPhoto: $('#btnConfirmPhoto'),

    // Snackbar
    snackbar: $('#snackbar'),
    snackbarText: $('#snackbarText'),
    snackbarAction: $('#snackbarAction'),

    // PM Modal
    pmModal: $('#pmModal'),
    pmModalOverlay: $('#pmModalOverlay'),
    pmModalClose: $('#pmModalClose'),
    pmForm: $('#pmForm'),

    // CM Modal
    cmModal: $('#cmModal'),
    cmModalOverlay: $('#cmModalOverlay'),
    cmModalClose: $('#cmModalClose'),
    cmForm: $('#cmForm'),

    // Engineering
    engModal: $('#engModal'),
    engModalOverlay: $('#engModalOverlay'),
    engModalClose: $('#engModalClose'),
    engForm: $('#engForm'),
    btnViewEngHistory: $('#btnViewEngHistory'),
    engHistoryModal: $('#engHistoryModal'),
    engHistoryOverlay: $('#engHistoryOverlay'),
    engHistoryClose: $('#engHistoryClose'),
    engHistoryBody: $('#engHistoryBody'),
    engHistoryEmpty: $('#engHistoryEmpty'),

    // Engineering BA (Berita Acara)
    engBAModal: $('#engBAModal'),
    engBAModalOverlay: $('#engBAModalOverlay'),
    engBAClose: $('#engBAClose'),
    baReportId: $('#baReportId'),
    baTechnician: $('#baTechnician'),
    baLocation: $('#baLocation'),
    baActivity: $('#baActivity'),
    baStatus: $('#baStatus'),
    baDescription: $('#baDescription'),
    baPhotoBeforeContainer: $('#baPhotoBeforeContainer'),
    baPhotoAfterContainer: $('#baPhotoAfterContainer'),
    baGeneratedTime: $('#baGeneratedTime'),
    baFullDateLocation: $('#baFullDateLocation'),
    baTechnicianPrintName: $('#baTechnicianPrintName'),
    baPICPrintName: $('#baPICPrintName'),
    sigTechnician: $('#sigTechnician'),
    sigPIC: $('#sigPIC'),
    btnClearSigTech: $('#btnClearSigTech'),
    btnClearSigPIC: $('#btnClearSigPIC'),
    btnFinalSubmitBA: $('#btnFinalSubmitBA'),
  };
  // ============================================
  // Time Update
  // ============================================
  function updateStatusTime() {
    const now = new Date();
    let h = now.getHours();
    const isAm = h < 12;
    h = h % 12 || 12; // 12-hour format like user picture
    const m = now.getMinutes().toString().padStart(2, '0');
    if (DOM.statusTime) DOM.statusTime.textContent = `${h}:${m} ${isAm ? 'AM' : 'PM'}`;
  }

  async function updateSystemStatus() {
    // 1. Update Battery
    if (DOM.statusBattery) {
      if ('getBattery' in navigator) {
        try {
          const battery = await navigator.getBattery();
          const updateBat = () => {
            DOM.statusBattery.textContent = Math.round(battery.level * 100) + '%';
          };
          updateBat();
          battery.addEventListener('levelchange', updateBat);
        } catch (e) {
          DOM.statusBattery.textContent = '80%';
        }
      } else {
        // iOS Fallback
        DOM.statusBattery.textContent = '80%';
      }
    }

    // 2. Update Network
    const updateNet = () => {
      const isOnline = navigator.onLine;
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;

      // If we are OFFLINE, hide the icons. If ONLINE, show based on type where possible.
      if (DOM.statusNetwork) {
        // iOS Safari doesn't support conn.type, so we show wifi if online
        const isWifi = (conn && (conn.type === 'wifi' || conn.effectiveType === '4g')) || isOnline;
        DOM.statusNetwork.style.display = (isOnline && isWifi) ? 'inline-block' : 'none';
      }

      if (DOM.statusCellular) {
        DOM.statusCellular.style.display = isOnline ? 'inline-block' : 'none';
      }
    };

    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
  }

  // ============================================
  // Tab Management
  // ============================================
  function setActiveTab(tab) {
    state.currentTab = tab;

    // Update tab styles
    $$('.tab-item').forEach((t) => t.classList.remove('active'));
    $(`[data-tab="${tab}"]`).classList.add('active');

    // Move indicator
    updateTabIndicator();

    // Load data
    loadTasks();
  }

  function updateTabIndicator() {
    const activeTab = $(`.tab-item[data-tab="${state.currentTab}"]`);
    if (activeTab && DOM.tabIndicator) {
      const rect = activeTab.getBoundingClientRect();
      const navRect = activeTab.parentElement.getBoundingClientRect();
      DOM.tabIndicator.style.left = `${rect.left - navRect.left}px`;
      DOM.tabIndicator.style.width = `${rect.width}px`;
    }
  }

  function updateCounts(counts) {
    state.counts = counts;
    DOM.countProgress.textContent = counts.progress;
    DOM.countApproval.textContent = counts.approval;
    DOM.countAll.textContent = counts.all;
  }

  function toggleReportModal(show) {
    if (show) {
      DOM.reportModalOverlay.classList.add('active');
      DOM.reportModal.classList.add('active');
    } else {
      DOM.reportModalOverlay.classList.remove('active');
      DOM.reportModal.classList.remove('active');
    }
  }

  function toggleSurveyModal(show) {
    if (show) {
      DOM.surveyModalOverlay.classList.add('active');
      DOM.surveyModal.classList.add('active');
      if (state.activeTask) loadSurveyProgress(state.activeTask.id);
    } else {
      DOM.surveyModalOverlay.classList.remove('active');
      DOM.surveyModal.classList.remove('active');
    }
  }

  function toggleSNPhotoModal(show) {
    if (show) {
      DOM.snPhotoModalOverlay.classList.add('active');
      DOM.snPhotoModal.classList.add('active');
    } else {
      DOM.snPhotoModalOverlay.classList.remove('active');
      DOM.snPhotoModal.classList.remove('active');
    }
  }

  function toggleDocModal(show) {
    if (show) {
      DOM.docModalOverlay.classList.add('active');
      DOM.docModal.classList.add('active');
    } else {
      DOM.docModalOverlay.classList.remove('active');
      DOM.docModal.classList.remove('active');
    }
  }

  function toggleDocsPhotoModal(show) {
    if (show) {
      DOM.docsPhotoModalOverlay.classList.add('active');
      DOM.docsPhotoModal.classList.add('active');
    } else {
      DOM.docsPhotoModalOverlay.classList.remove('active');
      DOM.docsPhotoModal.classList.remove('active');
    }
  }

  function toggleTechDataModal(show) {
    if (show) {
      DOM.techDataModalOverlay.classList.add('active');
      DOM.techDataModal.classList.add('active');
    } else {
      DOM.techDataModalOverlay.classList.remove('active');
      DOM.techDataModal.classList.remove('active');
    }
  }

  function updateSummaryCounts() {
    const getCounts = (container) => {
      if (!container) return { filled: 0, total: 0 };
      const items = container.querySelectorAll('.doc-card');
      const checked = container.querySelectorAll('.na-checkbox:checked');
      const hasImage = container.querySelectorAll('.captured-preview');

      // A field is filled if it's N/A checked OR if a photo is captured
      const filledSet = new Set();
      checked.forEach(cb => filledSet.add(cb.closest('.doc-card')));
      hasImage.forEach(img => filledSet.add(img.closest('.doc-card')));

      return { filled: filledSet.size, total: items.length };
    };

    const tech = getCounts(DOM.techItemsContainer);
    const sn = getCounts(DOM.snItemsContainer);
    const photo = getCounts(DOM.photoItemsContainer);
    const doc = getCounts(DOM.docItemsContainer);

    // Tech Data
    const tTotal = tech.total || 3;
    const tFilled = tech.filled || 0;
    DOM.summaryTechTotal.textContent = tTotal;
    DOM.summaryTechFilled.textContent = tFilled;
    if (DOM.summaryTechIncomplete) DOM.summaryTechIncomplete.textContent = tTotal - tFilled;

    // SN Photos
    if (DOM.summarySNTotal) {
      const sTotal = sn.total || 8; // User screenshot implied 8
      const sFilled = sn.filled || 0;
      DOM.summarySNTotal.textContent = sTotal;
      DOM.summarySNFilled.textContent = sFilled;
      DOM.summarySNIncomplete.textContent = sTotal - sFilled;
    }

    // Documentation Photos
    const pTotal = photo.total || 16;
    const pFilled = photo.filled || 0;
    DOM.summaryPhotoTotal.textContent = pTotal;
    DOM.summaryPhotoFilled.textContent = pFilled;
    if (DOM.summaryPhotoIncomplete) DOM.summaryPhotoIncomplete.textContent = pTotal - pFilled;

    // Docs
    const dTotal = doc.total || 2;
    const dFilled = doc.filled || 0;
    DOM.summaryDocTotal.textContent = dTotal;
    DOM.summaryDocFilled.textContent = dFilled;
    if (DOM.summaryDocIncomplete) DOM.summaryDocIncomplete.textContent = dTotal - dFilled;
  }

  function setTheme(theme) {
    state.theme = theme;
    localStorage.setItem('onsite_theme', theme);
    const landing = document.getElementById('landingScreen');
    const navbar = document.getElementById('dashboardNavbar');

    // Toggle global dark class
    if (theme === 'dark') {
      document.body.classList.add('dark-theme');
      if (landing) landing.style.background = 'linear-gradient(135deg, #0f172a 0%, #020617 100%)';
      if (navbar) navbar.style.background = 'linear-gradient(135deg, #020617 0%, #1e293b 100%)';
    } else {
      document.body.classList.remove('dark-theme');
      if (landing) landing.style.background = 'linear-gradient(135deg, #4f46e5 0%, #312e81 100%)';
      if (navbar) navbar.style.background = 'linear-gradient(135deg, #1e293b 0%, #0f172a 60%, rgba(56,189,248,0.15) 100%)';
    }

    updateThemeChips();
    showSnackbar(`Mode ${theme === 'dark' ? 'Gelap' : 'Terang'} diaktifkan.`);
  }

  function updateThemeChips() {
    const chips = $$('.theme-chip');
    if (!chips.length) return;
    chips.forEach(chip => {
      if (chip.dataset.theme === state.theme) {
        chip.style.borderColor = '#6366F1';
        chip.style.background = state.theme === 'dark' ? '#111827' : '#F3F4F6';
        chip.style.transform = 'scale(1.05)';
      } else {
        chip.style.borderColor = '#E5E7EB';
        chip.style.background = chip.dataset.theme === 'dark' ? '#1F2937' : '#fff';
        chip.style.transform = 'scale(1)';
      }
    });
  }

  // ============================================
  // Photo & Geolocation Logic
  // ============================================
  function startPhotoCapture(btn) {
    state.currentPhotoTarget = btn;
    DOM.cameraInput.click();
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // ----- INSTANT PREVIEW (Tanpa Watermark Dulu) -----
    // Memberikan feedback instan ke user bahwa foto sedang diproses
    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawDataUrl = event.target.result;
      displayCapturedPhoto(rawDataUrl); // Tampilkan thumbnail instan UI
      showSnackbar('📷 Memproses koordinat & watermark...', 2000);

      try {
        // Get location
        await updateCurrentLocation();

        // Watermark process
        const watermarkedDataUrl = await watermarkImage(file);
        if (watermarkedDataUrl) {
          // Update preview to the watermarked one
          displayCapturedPhoto(watermarkedDataUrl);
          updateSummaryCounts();
          showSnackbar('✅ Foto berhasil diwatermark! Sedang sinkronisasi...');

          // Auto Sync
          try {
            let category = 'Survey Photo';
            if (state.currentPhotoTarget) {
              const modalTitle = state.currentPhotoTarget.closest('.modal-content')?.querySelector('.modal-title');
              const docTitle = state.currentPhotoTarget.closest('.doc-card')?.querySelector('.doc-title, p');
              if (docTitle) category = docTitle.textContent;
              else if (modalTitle) category = modalTitle.textContent;
            }

            const taskId = state.activeTask ? state.activeTask.id : 'temp_task_' + Date.now();
            const res = await fetch(API.baseUrl + '/tasks/photos', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ taskId, photoCategory: category, imageData: watermarkedDataUrl })
            });

            if (res.ok) {
              showSnackbar('✅ Foto tersinkronisasi dengan Database!');
            } else {
              const errData = await res.json().catch(() => ({}));
              showSnackbar(`❌ Server: ${errData.message || 'Eror Sinkronisasi'}`);
            }
          } catch (err) {
            console.error('API Sync Error:', err);
            showSnackbar('❌ Gagal terhubung ke Server (Cek Wi-Fi/Koneksi)');
          }
        }
      } catch (err) {
        console.error('Watermark Error:', err);
        showSnackbar('❌ Gagal memproses foto.');
      }
    };
    reader.onerror = () => showSnackbar('❌ Gagal membaca foto.');
    reader.readAsDataURL(file);

    // Reset input
    e.target.value = '';
  }

  async function updateCurrentLocation() {
    return new Promise((resolve) => {
      // Perpendek timeout agar user tidak bosan menunggu
      if (!navigator.geolocation) {
        console.warn('Geolocation not supported');
        useFallbackLocation();
        resolve();
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          state.currentLocation = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            alt: pos.coords.altitude || 0
          };

          try {
            // Coba dapatkan alamat asli dari titik koordinat (Reverse Geocoding)
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
            if (res.ok) {
              const data = await res.json();
              if (data && data.address) {
                const addr = data.address;
                const village = addr.village || addr.suburb || addr.neighbourhood || '';
                const district = addr.county || addr.city_district || addr.town || addr.city || '';
                const stateProv = addr.state || '';

                const parts = [village, district, stateProv].filter(p => p !== '');
                state.currentLocation.address = parts.join(', ');
              } else if (data && data.display_name) {
                state.currentLocation.address = data.display_name.split(',').slice(0, 3).join(',');
              }
            }
          } catch (e) {
            console.warn('Geocoding gagal, gunakan fallback alamat task', e);
          }

          resolve();
        },
        (err) => {
          console.warn('Geolocation err:', err);
          useFallbackLocation();
          resolve();
        },
        // Fast: accept cached position (up to 5 min), low accuracy, very short timeout
        { enableHighAccuracy: false, timeout: 3500, maximumAge: 300000 }
      );
    });
  }

  function useFallbackLocation() {
    // If we have an active task, use its location as fallback
    if (state.activeTask && state.activeTask.location) {
      state.currentLocation = {
        lat: state.activeTask.location.lat,
        lng: state.activeTask.location.lng,
        alt: 0
      };
      console.log('Using task location as fallback');
    }
  }

  function watermarkImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = DOM.watermarkCanvas;
          const ctx = canvas.getContext('2d');

          // Set dimensions (downscale for stability on busy/bright photos)
          const MAX_WIDTH = 640; // Reduced from 800 for maximum mobile sync reliability
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }

          canvas.width = width;
          canvas.height = height;

          // Draw original image
          ctx.drawImage(img, 0, 0, width, height);

          // Generate metadata
          const now = new Date();
          const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
          const pDate = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${now.toTimeString().split(' ')[0]}`;

          const lat = state.currentLocation.lat;
          const lng = state.currentLocation.lng;
          const latStr = Math.abs(lat).toFixed(6).replace('.', ',') + (lat >= 0 ? 'N' : 'S');
          const lngStr = Math.abs(lng).toFixed(6).replace('.', ',') + (lng >= 0 ? 'E' : 'W');
          const coordStr = `${latStr} ${lngStr}`;

          let addressStr = state.currentLocation.address || 'Alamat Tidak Diketahui';
          if (!addressStr || addressStr === 'Alamat Tidak Diketahui') {
            if (state.activeTask && state.activeTask.description) {
              addressStr = state.activeTask.description
                .replace(/Desa:\s*/gi, '')
                .replace(/Kecamatan:\s*/gi, '')
                .replace(/Kabupaten:\s*/gi, '')
                .replace(/Provinsi:\s*/gi, '');
            }
          }

          const altStr = `Altitude:${(state.currentLocation.alt || 0).toFixed(1)}m`;

          let siteNameStr = 'UNKNOWN SITE';
          let siteIdStr = '';
          if (state.activeTask) {
            siteIdStr = state.activeTask.id || '';
            siteNameStr = state.activeTask.title ? state.activeTask.title.toUpperCase() : 'UNKNOWN SITE';
          }

          // Add Text
          ctx.font = 'bold 20px sans-serif'; // Ukuran lebih kecil

          const paddingLeft = 15;
          const bottomStart = height - 150; // disesuaikan untuk 6 baris kecil
          const lineHeights = 24; // jarak antar baris lebih rapat

          // Helper for stroke and fill
          function drawShadowedText(text, x, y) {
            if (!text) return;
            ctx.shadowColor = "rgba(0,0,0,0.8)";
            ctx.shadowBlur = 4;
            ctx.lineWidth = 4;
            ctx.strokeStyle = "black";
            ctx.strokeText(text, x, y);
            ctx.shadowBlur = 0; // reset for fill to be sharp
            ctx.fillStyle = "white";
            ctx.fillText(text, x, y);
          }

          drawShadowedText(pDate, paddingLeft, bottomStart);
          drawShadowedText(coordStr, paddingLeft, bottomStart + lineHeights);
          drawShadowedText(addressStr, paddingLeft, bottomStart + lineHeights * 2);
          drawShadowedText(altStr, paddingLeft, bottomStart + lineHeights * 3);
          drawShadowedText(siteNameStr, paddingLeft, bottomStart + lineHeights * 4);
          if (siteIdStr) {
            drawShadowedText(siteIdStr, paddingLeft, bottomStart + lineHeights * 5);
          }

          // Output as compressed JPEG (0.6 quality) for peak sync stability
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function displayCapturedPhoto(dataUrl) {
    if (!state.currentPhotoTarget) return;

    const btn = state.currentPhotoTarget;
    // Remove old preview if exists
    const oldImg = btn.querySelector('.captured-preview');
    if (oldImg) oldImg.remove();

    // Hide icon
    const icon = btn.querySelector('.material-icons');
    if (icon) icon.style.display = 'none';

    // Generate metadata
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const pDate = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} ${now.toTimeString().split(' ')[0]}`;

    // Coordinates (5,278360S 123,109169E)
    const lat = state.currentLocation.lat;
    const lng = state.currentLocation.lng;
    const latStr = Math.abs(lat).toFixed(6).replace('.', ',') + (lat >= 0 ? 'N' : 'S');
    const lngStr = Math.abs(lng).toFixed(6).replace('.', ',') + (lng >= 0 ? 'E' : 'W');
    const coordStr = `${latStr} ${lngStr}`;

    // Actual Address
    let addressStr = state.currentLocation.address || 'Alamat Tidak Diketahui';
    if (!addressStr || addressStr === 'Alamat Tidak Diketahui') {
      if (state.activeTask && state.activeTask.description) {
        // Membersihkan label berlebihan agar alamat bersih di-print
        addressStr = state.activeTask.description
          .replace(/Desa:\s*/gi, '')
          .replace(/Kecamatan:\s*/gi, '')
          .replace(/Kabupaten:\s*/gi, '')
          .replace(/Provinsi:\s*/gi, '');
      }
    }

    // Altitude
    const altStr = `Altitude:${(state.currentLocation.alt || 0).toFixed(1)}m`;

    // Site Name
    let siteNameStr = 'UNKNOWN SITE';
    let siteIdStr = '';
    if (state.activeTask) {
      siteIdStr = state.activeTask.id || '';
      siteNameStr = state.activeTask.title ? state.activeTask.title.toUpperCase() : 'UNKNOWN SITE';
    }

    // Add Image
    const img = document.createElement('img');
    img.src = dataUrl;
    img.className = 'captured-preview';
    img.dataset.wm1 = pDate;
    img.dataset.wm2 = coordStr;
    img.dataset.wm3 = addressStr;
    img.dataset.wm4 = altStr;
    img.dataset.wm5 = siteNameStr;
    img.dataset.wm6 = siteIdStr;
    img.style.cssText = 'position: absolute; top:0; left:0; width:100%; height:100%; object-fit: cover; border-radius: 0px; z-index: 5; pointer-events: none; box-shadow: 0 2px 4px rgba(0,0,0,0.1);';
    btn.appendChild(img);
  }

  function togglePhotoReviewModal(show) {
    if (show) {
      DOM.photoReviewModalOverlay.classList.add('active');
      DOM.photoReviewModal.classList.add('active');
    } else {
      DOM.photoReviewModalOverlay.classList.remove('active');
      DOM.photoReviewModal.classList.remove('active');
    }
  }

  function openPhotoReview(dataUrl) {
    DOM.photoReviewImage.src = dataUrl;
    togglePhotoReviewModal(true);
  }

  // ============================================
  // Task Loading
  // ============================================
  async function loadTasks() {
    const cacheKey = `${state.currentTab}-${state.searchQuery}-${state.sortBy}`;

    // First, check in-memory cache
    if (state.cache[cacheKey]) {
      renderTasks(state.cache[cacheKey], false);
    }

    state.isLoading = true;

    // For INITIAL load or when no data is cached, use a short delay to prevent flicker
    // But if we already have some tasks from localStorage, don't show spinner unless it's really slow
    const delay = (state.persistentTasks.length > 0 && state.currentTab === 'progress') ? 1000 : 200;
    const loadingTimer = setTimeout(() => {
      if (state.isLoading) showLoading();
    }, delay);

    try {
      const params = {
        status: state.currentTab,
        sort: state.sortBy,
      };
      if (state.searchQuery) {
        params.search = state.searchQuery;
      }

      const result = await API.getTasks(params);

      if (result.success) {
        let tasks = result.data;

        // Client-side priority filter
        if (state.filterPriority !== 'all') {
          tasks = tasks.filter((t) => t.priority === state.filterPriority);
        }

        // Module filter (Datasite vs PM vs CM vs Engineering)
        if (state.currentModule === 'pm') {
          tasks = tasks.filter(t => (t.subId && t.subId.startsWith('PM.')) || (t.description && t.description.includes('[PM]')));
        } else if (state.currentModule === 'cm') {
          tasks = tasks.filter(t => (t.subId && t.subId.startsWith('CM.')) || (t.description && t.description.includes('[CM]')));
        } else if (state.currentModule === 'engineering') {
          tasks = tasks.filter(t => (t.subId && t.subId.startsWith('ENG')) || (t.description && t.description.includes('[ENG]')));
        } else {
          // Default: Exclude PM, CM, and ENG tasks in Data Site module
          tasks = tasks.filter(t =>
            !(t.subId && t.subId.startsWith('PM')) && !(t.description && t.description.includes('[PM]')) &&
            !(t.subId && t.subId.startsWith('CM')) && !(t.description && t.description.includes('[CM]')) &&
            !(t.subId && t.subId.startsWith('ENG')) && !(t.description && t.description.includes('[ENG]'))
          );
        }

        state.tasks = tasks;
        state.cache[cacheKey] = tasks;

        // Persistence (only for primary list)
        if (state.currentTab === 'progress' && !state.searchQuery) {
          localStorage.setItem('onsite_persistent_tasks', JSON.stringify(tasks));
          localStorage.setItem('onsite_persistent_counts', JSON.stringify(result.counts));
        }

        updateCounts(result.counts);
        renderTasks(tasks);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
      showSnackbar('Gagal memuat data. Silakan coba lagi.');
      renderTasks([]);
    } finally {
      state.isLoading = false;
      clearTimeout(loadingTimer);
      hideLoading();
    }
  }

  // ============================================
  // Rendering
  // ============================================
  function showLoading() {
    DOM.loadingContainer.style.display = 'flex';
    // Don't hide the task list yet to keep the UI stable if we have old data
    if (!state.tasks || state.tasks.length === 0) {
      DOM.taskList.style.display = 'none';
      DOM.emptyState.style.display = 'none';
    }
  }

  function hideLoading() {
    DOM.loadingContainer.style.display = 'none';
  }

  function renderTasks(tasks, hideLoader = true) {
    if (hideLoader) hideLoading();

    if (!tasks || tasks.length === 0) {
      if (hideLoader) {
        DOM.emptyState.style.display = 'flex';
        DOM.taskList.style.display = 'none';
      }
      return;
    }

    DOM.emptyState.style.display = 'none';
    DOM.taskList.style.display = 'block';

    // Optimization: only update DOM if content actually changed or if it was forced
    const newHtml = tasks.map((task, i) => createTaskCard(task, i)).join('');
    if (DOM.taskList.innerHTML !== newHtml) {
      DOM.taskList.innerHTML = newHtml;

      // Re-attach click handlers only if HTML was updated
      $$('.task-card').forEach((card) => {
        card.addEventListener('click', () => {
          const taskId = card.dataset.taskId;
          openTaskDetail(taskId);
        });
      });
    }
  }

  function createTaskCard(task) {
    const planDate = task.planDate || 'N/A';
    const distance = task.distance || '0 km';
    const distValue = distance.split(' ')[0] || '0';
    const distUnit = distance.split(' ').slice(1).join(' ') || 'km';
    const reportStatus = task.reportStatus || 'N/A';
    const priorityColor = {
      'high': '#EF5350',
      'medium': '#FF9800',
      'normal': '#6366F1',
      'low': '#4CAF50'
    }[task.priority] || '#6366F1';

    // Logic to hide/show badge based on user request
    const showBadge = state.currentTab === 'all' && reportStatus === 'Accept';

    // Resolve location name reliably
    const displayLocationName = (task.location && task.location.name) || task.locationName || task.title || task.id;

    return `
      <div class="task-card" data-task-id="${task.id}" style="padding: 16px; border-bottom: 1px solid #f0f0f0; display: flex; align-items: flex-start; gap: 12px; position: relative;">
        <!-- Priority Indicator Bar -->
        <div style="width: 4px; height: 100%; position: absolute; left: 0; top: 0; background: ${priorityColor}; border-radius: 0 4px 4px 0;"></div>
        
        <div class="task-info" style="flex: 1; min-width: 0;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="font-size: 0.95rem; font-weight: 800; color: #1A237E; letter-spacing: -0.2px;">${escapeHtml(displayLocationName)}</span>
            <span style="font-size: 0.8rem; color: #666; font-weight: 600;">${escapeHtml(distValue)} <small style="font-weight: 400; opacity: 0.7;">${escapeHtml(distUnit)}</small></span>
          </div>
          
          <h3 style="font-size: 1.05rem; font-weight: 700; color: #333; margin: 0 0 4px 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(task.id)}</h3>
          
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <p style="font-size: 0.8rem; color: #757575; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 70%;">${escapeHtml(task.subId || 'No Sub ID')} • ${escapeHtml(planDate)}</p>
            ${showBadge ? `
              <span class="badge" style="background: #E8F5E9; color: #2E7D32; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 700;">ACCEPT</span>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(text).replace(/[&<>"']/g, m => map[m]);
  }

  // ============================================
  // Task Detail Modal
  // ============================================
  async function openTaskDetail(taskId) {
    try {
      const result = await API.getTask(taskId);
      if (result.success) {
        state.activeTask = result.data; // TRACK ACTIVE TASK
        renderTaskDetail(result.data);
        toggleModal(true);
      }
    } catch (error) {
      showSnackbar('Gagal memuat detail tugas.');
    }
  }

  function renderTaskDetail(task) {
    const createdDate = new Date(task.createdAt).toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    DOM.modalBody.innerHTML = `
      <div class="detail-section">
        <p class="detail-label">Judul Tugas</p>
        <p class="detail-value" style="font-size: 1.1rem; font-weight: 700;">
          ${task.status === 'approval' ? (escapeHtml(task.location.name) || escapeHtml(task.title) || escapeHtml(task.id)) : (escapeHtml(task.title) || escapeHtml(task.id))}
        </p>
      </div>

      <div class="detail-section">
        <p class="detail-label">Deskripsi</p>
        <p class="detail-value">
          ${task.status === 'approval' ? `Site ID: ${escapeHtml(task.id)}` : (escapeHtml(task.description)
        .replace(/Village:/g, 'Desa:')
        .replace(/District:/g, 'Kecamatan:')
        .replace(/Regency:/g, 'Kabupaten:')
        .replace(/Province:/g, 'Provinsi:') || 'Belum ada deskripsi.')}
        </p>
      </div>

      <div class="detail-section">
        <p class="detail-label">Status</p>
        <span class="detail-status-badge ${task.status}">${task.status.toUpperCase()}</span>
      </div>

      <div class="detail-section">
        <p class="detail-label">Prioritas</p>
        <span class="task-badge ${task.priority}" style="font-size: 0.8rem;">${task.priority.toUpperCase()}</span>
      </div>

      <div class="detail-section">
        <p class="detail-label">Penugasan</p>
        <p class="detail-value">${escapeHtml(task.assignee)}</p>
      </div>

      ${task.status !== 'approval' ? `
      <div class="detail-section">
        <p class="detail-label">Lokasi</p>
        <div class="detail-location" style="display: flex; align-items: flex-start; gap: 8px;">
          <span class="material-icons" style="color: #6366F1; margin-top: 4px;">location_on</span>
          <div>
            <a href="/map?taskId=${task.id}&lat=${task.location.lat}&lng=${task.location.lng}" style="text-decoration: none; color: inherit;">
               <p class="detail-value" style="font-weight: 700; font-size: 1rem; cursor: pointer;">${escapeHtml(task.location.name)}</p>
            </a>
            <div style="margin-top: 4px;">
               <p style="font-size: 0.85rem; color: #757575; margin-bottom: 8px;">${task.location.lat}, ${task.location.lng}</p>
               <a href="https://www.google.com/maps/search/?api=1&query=${task.location.lat},${task.location.lng}" target="_blank" class="btn btn-sm btn-outline" style="font-size: 0.75rem; padding: 4px 8px; border: 1px solid #4285F4; color: #4285F4; display: inline-flex; align-items: center; gap: 4px; text-decoration: none; border-radius: 4px;">
                 <span class="material-icons" style="font-size: 1rem;">map</span>
                 Buka di Google Maps
               </a>
            </div>
          </div>
        </div>
      </div>
      ` : ''}

      <div class="detail-section">
        <p class="detail-label">${task.status === 'approval' ? 'Di Submit Pada' : 'Dibuat Pada'}</p>
        <p class="detail-value">${createdDate}</p>
      </div>

      <div class="detail-section" style="margin-top: 30px; border-top: 1px solid #eee; padding-top: 20px;">
        ${((task.subId && task.subId.startsWith('ENG')) || (task.description && task.description.includes('[ENG]'))) ? `
          <!-- ENGINEERING BUTTONS -->
          <button class="btn btn-block btn-primary" id="btnReport" style="margin-bottom: 12px; border-radius: 8px; background: #4F46E5; border: none; color: white;">
            <span class="material-icons" style="margin-right: 8px;">fact_check</span>
            Report Berita Acara
          </button>
          
          ${task.status === 'approval' ? `
            <button class="btn btn-block" id="btnReject" style="margin-bottom: 12px; border-radius: 8px; background: #EF4444; border: none; color: white;">
              <span class="material-icons" style="margin-right: 8px;">undo</span>
              Reject (Balik ke Progress)
            </button>
            <button class="btn btn-block" id="btnAccept" style="border-radius: 8px; background: #10B981; border: none; color: white; padding: 10px;">
              <span class="material-icons" style="margin-right: 8px;">verified</span>
              Accept (Selesai)
            </button>
          ` : `
            <button class="btn btn-block" id="btnEditTask" style="margin-bottom: 12px; border-radius: 8px; background: #6366F1; border: none; color: white;">
              <span class="material-icons" style="margin-right: 8px;">rate_review</span>
              Review / Edit
            </button>
            <button class="btn btn-block" id="btnDeleteTask" style="color: #d32f2f; background: #FFEBEE; border: 1px solid #FFCDD2; border-radius: 8px;">
              <span class="material-icons" style="margin-right: 8px;">delete_outline</span>
              Hapus
            </button>
          `}
        ` : `
          <!-- DEFAULT BUTTONS (DATA SITE / SURVEY) -->
          ${task.status === 'approval' ? `
            <button class="btn btn-block btn-primary" id="btnCekDokumentasi" style="margin-bottom: 12px; border-radius: 8px; background: #6366F1; border: none; color: white;">
              <span class="material-icons" style="margin-right: 8px;">visibility</span>
              Cek Dokumentasi
            </button>
            <button class="btn btn-block" id="btnReject" style="margin-bottom: 12px; border-radius: 8px; background: #EF4444; border: none; color: white;">
              <span class="material-icons" style="margin-right: 8px;">undo</span>
              Reject (Balik ke Progress)
            </button>
            <button class="btn btn-block" id="btnAccept" style="border-radius: 8px; background: #10B981; border: none; color: white; padding: 10px;">
              <span class="material-icons" style="margin-right: 8px;">verified</span>
              Accept (Selesai)
            </button>
          ` : `
            <button class="btn btn-block btn-primary" id="btnReport" style="margin-bottom: 12px; border-radius: 8px; background: #4F46E5; border: none; color: white;">
              <span class="material-icons" style="margin-right: 8px;">fact_check</span>
              Report
            </button>
            <button class="btn btn-block" id="btnEditTask" style="margin-bottom: 12px; border-radius: 8px; background: #6366F1; border: none; color: white;">
              <span class="material-icons" style="margin-right: 8px;">rate_review</span>
              Review / Edit
            </button>
            <button class="btn btn-block" id="btnDeleteTask" style="color: #d32f2f; background: #FFEBEE; border: 1px solid #FFCDD2; border-radius: 8px;">
              <span class="material-icons" style="margin-right: 8px;">delete_outline</span>
              Hapus
            </button>
          `}
        `}
      </div>
    `;

    // COMMON LISTENERS (btnReport, btnReject, btnAccept, btnDelete)
    const btnReport = document.getElementById('btnReport');
    if (btnReport) {
      btnReport.addEventListener('click', async () => {
        if (isEngineering) {
          showSnackbar('🔍 Memuat Berita Acara...');
          try {
            let fetchId = null;
            if (task.subId && task.subId.startsWith('ENG')) fetchId = task.subId;
            else if (task.id && typeof task.id === 'string' && task.id.startsWith('ENG')) fetchId = task.id;
            if (!fetchId && task.description) {
              const match = task.description.match(/ID:\s*(ENG-[0-9]+)/i);
              if (match) fetchId = match[1];
            }
            if (!fetchId) fetchId = task.subId || task.id;

            const res = await API.getEngineeringReport(fetchId);
            if (res.success && res.data) {
              openEngineeringBA(res.data, true);
              toggleModal(false);
            } else {
              showSnackbar('⚠️ Berita Acara tidak ditemukan (ID: ' + fetchId + ')');
            }
          } catch (err) {
            showSnackbar('⚠️ Gagal mengambil Berita Acara.');
          }
        } else {
          // Standard Survey Report
          DOM.reportDetailId.textContent = task.id;
          updateSummaryCounts();
          toggleReportModal(true);
          toggleModal(false);
        }
      });
    }

    const btnCekDok = document.getElementById('btnCekDokumentasi');
    if (btnCekDok) {
      btnCekDok.addEventListener('click', () => {
        toggleSurveyModal(true);
        toggleModal(false);
      });
    }

    const btnReject = document.getElementById('btnReject');
    if (btnReject) {
      btnReject.addEventListener('click', async () => {
        if (confirm('Site ini akan dikembalikan ke menu PROGRESS?')) {
          try {
            const res = await API.updateTask(task.id, { status: 'progress' });
            if (res.success) {
              showSnackbar('⏪ Site telah dikembalikan ke Progress.');
              toggleModal(false);
              loadTasks();
            }
          } catch (err) { showSnackbar('❌ Gagal me-reject site.'); }
        }
      });
    }

    const btnAccept = document.getElementById('btnAccept');
    if (btnAccept) {
      btnAccept.addEventListener('click', async () => {
        if (confirm('Apakah dokumentasi sudah benar?')) {
          try {
            const res = await API.updateTask(task.id, { status: 'accepted' });
            if (res.success) {
              showSnackbar('✅ Site berhasil di-Accept!');
              toggleModal(false);
              loadTasks();
              setActiveTab('all');
            }
          } catch (err) { showSnackbar('❌ Gagal meng-accept site.'); }
        }
      });
    }

    const btnEdit = document.getElementById('btnEditTask');
    if (btnEdit) {
      btnEdit.addEventListener('click', () => {
        if (isEngineering) {
          showSnackbar('👷 Fitur edit Engineering sedang dikembangkan.');
          return;
        }
        const detailModal = document.getElementById('addSiteModal');
        detailModal.querySelector('.modal-title').textContent = 'Review / Perbarui Site';
        document.getElementById('siteId').value = task.id;
        document.getElementById('siteId').readOnly = true;
        document.getElementById('locationName').value = task.location.name;
        document.getElementById('coordinates').value = `${task.location.lat}, ${task.location.lng}`;
        const d = task.description || '';
        const getVal = (label) => {
          const regex = new RegExp(`${label}:\\s*([^,]+)`);
          const match = d.match(regex);
          return match ? match[1].trim() : '';
        };
        document.getElementById('village').value = getVal('Desa');
        document.getElementById('district').value = getVal('Kecamatan');
        document.getElementById('regency').value = getVal('Kabupaten');
        document.getElementById('province').value = getVal('Provinsi');
        state.editingTaskId = task.id;
        toggleAddSiteModal(true);
        toggleModal(false);
      });

      document.getElementById('btnDeleteTask').addEventListener('click', async () => {
        if (confirm('Apakah Anda yakin ingin menghapus lokasi ini dari database?')) {
          try {
            const res = await API.deleteTask(task.id);
            if (res.success) {
              showSnackbar('✅ Lokasi berhasil dihapus!');
              toggleModal(false);
              loadTasks();
            }
          } catch (err) {
            showSnackbar('❌ Gagal menghapus lokasi.');
          }
        }
      });
    }
  }

  // ============================================
  // Drawer
  // ============================================
  function toggleDrawer(open) {
    state.isDrawerOpen = open;
    DOM.drawer.classList.toggle('active', open);
    DOM.drawerOverlay.classList.toggle('active', open);
    document.body.classList.toggle('no-scroll', open);
  }

  // ============================================
  // Search
  // ============================================
  function toggleSearch(open) {
    state.isSearchOpen = open;
    DOM.searchBar.classList.toggle('hidden', !open);

    if (open) {
      DOM.searchInput.focus();
    } else {
      DOM.searchInput.value = '';
      state.searchQuery = '';
      loadTasks();
    }
  }

  // ============================================
  // Filter Bottom Sheet
  // ============================================
  function toggleFilter(open) {
    state.isFilterOpen = open;
    DOM.filterSheet.classList.toggle('active', open);
    DOM.filterOverlay.classList.toggle('active', open);
    document.body.classList.toggle('no-scroll', open);
  }

  // ============================================
  // Sort Bottom Sheet
  // ============================================
  function toggleSort(open) {
    state.isSortOpen = open;
    DOM.sortSheet.classList.toggle('active', open);
    DOM.sortOverlay.classList.toggle('active', open);
    document.body.classList.toggle('no-scroll', open);
  }

  // ============================================
  // Modal
  // ============================================
  function toggleModal(open) {
    state.isModalOpen = open;
    DOM.taskModal.classList.toggle('active', open);
    DOM.taskModalOverlay.classList.toggle('active', open);
    document.body.classList.toggle('no-scroll', open);
  }

  // ============================================
  // Snackbar
  // ============================================
  let snackbarTimeout = null;

  function showSnackbar(message, duration = 2000) {
    DOM.snackbarText.textContent = message;
    DOM.snackbar.classList.add('active');

    if (snackbarTimeout) clearTimeout(snackbarTimeout);
    snackbarTimeout = setTimeout(() => {
      DOM.snackbar.classList.remove('active');
    }, duration);
  }

  // ============================================
  // Utility Functions
  // ============================================
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  function getTimeAgo(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays < 7) return `${diffDays} hari lalu`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  }

  // Debounce helper
  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // ============================================
  // Event Listeners
  // ============================================
  function initEventListeners() {
    // Dashboard Navigation (Back Button)
    if (DOM.backToDashboard) {
      DOM.backToDashboard.addEventListener('click', () => {
        const dashboardMenu = document.getElementById('dashboardMenuScreen');
        if (dashboardMenu) {
          dashboardMenu.style.display = 'flex';
          dashboardMenu.style.opacity = '0';
          requestAnimationFrame(() => {
            dashboardMenu.style.opacity = '1';
          });
        }
      });
    }

    // FAB Menu Dropdown
    if (DOM.fabMenuBtn && DOM.fabDropdownMenu) {
      DOM.fabMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = DOM.fabDropdownMenu.style.display === 'flex';
        DOM.fabDropdownMenu.style.display = isOpen ? 'none' : 'flex';
        DOM.fabMenuBtn.querySelector('span').textContent = isOpen ? 'menu' : 'close';
        if (!isOpen) {
          DOM.fabMenuBtn.style.background = '#6366F1';
          DOM.fabMenuBtn.style.color = '#fff';
        } else {
          DOM.fabMenuBtn.style.background = '#fff';
          DOM.fabMenuBtn.style.color = '#1e293b';
        }
      });

      // Dropdown items
      $$('.dropdown-item').forEach(item => {
        item.addEventListener('click', () => {
          const action = item.dataset.action;
          DOM.fabDropdownMenu.style.display = 'none';
          DOM.fabMenuBtn.querySelector('span').textContent = 'menu';
          DOM.fabMenuBtn.style.background = '#fff';
          DOM.fabMenuBtn.style.color = '#1e293b';

          if (action === 'home') {
            // Back to Dashboard Menu if in list, or just close if already there
            const dashboardMenu = document.getElementById('dashboardMenuScreen');
            if (dashboardMenu) {
              dashboardMenu.style.display = 'flex';
              dashboardMenu.style.opacity = '0';
              requestAnimationFrame(() => dashboardMenu.style.opacity = '1');
            }
          } else if (action === 'settings') {
            DOM.settingsModal.classList.add('active');
            DOM.settingsModalOverlay.classList.add('active');
            updateThemeChips();
          } else if (action === 'map') {
            window.location.href = '/map';
          } else if (action === 'locate') {
            window.location.href = '/map?locate=true';
          } else {
            showSnackbar(`Fitur ${item.textContent.trim()} akan segera hadir.`);
          }
        });
      });

      // Close on click outside
      document.addEventListener('click', (e) => {
        if (!DOM.fabDropdownMenu.contains(e.target) && e.target !== DOM.fabMenuBtn) {
          DOM.fabDropdownMenu.style.display = 'none';
          DOM.fabMenuBtn.querySelector('span').textContent = 'menu';
          DOM.fabMenuBtn.style.background = '#fff';
          DOM.fabMenuBtn.style.color = '#1e293b';
        }
      });
    }

    // Menu / Drawer
    DOM.drawerOverlay.addEventListener('click', () => toggleDrawer(false));

    // Drawer items
    $$('.drawer-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        const href = item.getAttribute('href');

        // If the link has a real URL (not #), allow navigation
        if (href && href !== '#') {
          // Let the browser navigate naturally
          $$('.drawer-item').forEach((i) => i.classList.remove('active'));
          item.classList.add('active');
          toggleDrawer(false);
          return; // Don't prevent default - allow navigation
        }

        // For placeholder links, prevent default and show snackbar
        e.preventDefault();
        $$('.drawer-item').forEach((i) => i.classList.remove('active'));
        item.classList.add('active');
        toggleDrawer(false);
        showSnackbar(`Halaman "${item.querySelector('span:last-child').textContent}" dipilih`);
      });
    });

    // Search
    DOM.searchBtn.addEventListener('click', () => toggleSearch(true));
    DOM.searchClose.addEventListener('click', () => toggleSearch(false));
    DOM.searchInput.addEventListener(
      'input',
      debounce((e) => {
        state.searchQuery = e.target.value.trim();
        loadTasks();
      }, 300)
    );

    // Sort
    DOM.sortBtn.addEventListener('click', () => toggleSort(true));
    DOM.sortOverlay.addEventListener('click', () => toggleSort(false));
    DOM.sortApply.addEventListener('click', () => {
      const selected = $('input[name="sort"]:checked');
      if (selected) {
        state.sortBy = selected.value;
      }
      toggleSort(false);
      loadTasks();
    });

    // Filter
    DOM.filterBtn.addEventListener('click', () => toggleFilter(true));
    DOM.filterOverlay.addEventListener('click', () => toggleFilter(false));

    $$('.filter-chips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('.filter-chips .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
      });
    });

    DOM.filterReset.addEventListener('click', () => {
      $$('.filter-chips .chip').forEach((c) => c.classList.remove('active'));
      $$('.filter-chips .chip')[0].classList.add('active');
      state.filterPriority = 'all';
      toggleFilter(false);
      loadTasks();
    });

    DOM.filterApply.addEventListener('click', () => {
      const activeChip = $('.filter-chips .chip.active');
      state.filterPriority = activeChip ? activeChip.dataset.priority : 'all';
      toggleFilter(false);
      loadTasks();
    });

    // Tabs
    $$('.tab-item').forEach((tab) => {
      tab.addEventListener('click', () => {
        setActiveTab(tab.dataset.tab);
      });
    });

    // Modal
    DOM.modalClose.addEventListener('click', () => toggleModal(false));
    DOM.taskModalOverlay.addEventListener('click', () => toggleModal(false));

    // Modal Report
    DOM.reportModalClose.addEventListener('click', () => {
      toggleReportModal(false);
      toggleModal(true); // Back to Task Detail
    });
    DOM.reportModalOverlay.addEventListener('click', () => toggleReportModal(false));
    DOM.btnFillSurvey.addEventListener('click', () => {
      toggleReportModal(false);
      toggleSurveyModal(true);
    });

    // Modal Survey
    DOM.surveyModalClose.addEventListener('click', () => {
      toggleSurveyModal(false);
      toggleReportModal(true); // Back to Report Details
    });
    DOM.surveyModalOverlay.addEventListener('click', () => toggleSurveyModal(false));
    DOM.btnOpenSNPhotos.addEventListener('click', () => {
      toggleSurveyModal(false);
      toggleSNPhotoModal(true);
    });

    // Modal SN Photo
    DOM.snPhotoModalClose.addEventListener('click', () => {
      toggleSNPhotoModal(false);
      toggleSurveyModal(true); // Back to Survey
    });
    DOM.snPhotoModalOverlay.addEventListener('click', () => toggleSNPhotoModal(false));

    // Modal Documentation Photo
    DOM.docsPhotoModalClose.addEventListener('click', () => {
      toggleDocsPhotoModal(false);
      toggleSurveyModal(true); // Back to Survey
    });
    DOM.docsPhotoModalOverlay.addEventListener('click', () => toggleDocsPhotoModal(false));
    DOM.btnOpenDocsPhoto.addEventListener('click', () => {
      toggleSurveyModal(false);
      toggleDocsPhotoModal(true);
    });

    // Modal Tech Data
    DOM.techDataModalClose.addEventListener('click', () => {
      toggleTechDataModal(false);
      toggleSurveyModal(true); // Back to Survey
    });
    DOM.techDataModalOverlay.addEventListener('click', () => toggleTechDataModal(false));
    DOM.btnOpenTechData.addEventListener('click', () => {
      toggleSurveyModal(false);
      toggleTechDataModal(true);
    });

    // Modal Doc
    DOM.docModalClose.addEventListener('click', () => {
      toggleDocModal(false);
      toggleSurveyModal(true); // Back to Survey
    });
    DOM.docModalOverlay.addEventListener('click', () => toggleDocModal(false));
    DOM.btnOpenDocs.addEventListener('click', () => {
      toggleSurveyModal(false);
      toggleDocModal(true);
    });

    // Photo Capture Delegation
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.photo-upload-btn');
      if (btn) {
        const existingImg = btn.querySelector('.captured-preview');
        if (existingImg) {
          state.currentPhotoTarget = btn;
          openPhotoReview(
            existingImg.src,
            existingImg.dataset.wm1,
            existingImg.dataset.wm2,
            existingImg.dataset.wm3,
            existingImg.dataset.wm4,
            existingImg.dataset.wm5,
            existingImg.dataset.wm6
          );
        } else {
          startPhotoCapture(btn);
        }
      }
    });

    DOM.cameraInput.addEventListener('change', handlePhotoUpload);

    // Photo Review Modal Listeners
    DOM.photoReviewClose.addEventListener('click', () => togglePhotoReviewModal(false));
    DOM.photoReviewModalOverlay.addEventListener('click', () => togglePhotoReviewModal(false));
    DOM.btnConfirmPhoto.addEventListener('click', () => togglePhotoReviewModal(false));
    DOM.btnRetakePhoto.addEventListener('click', () => {
      togglePhotoReviewModal(false);
      if (state.currentPhotoTarget) {
        startPhotoCapture(state.currentPhotoTarget);
      }
    });

    // Modal Add Site / PM / CM / Engineering
    DOM.fabAddSite.addEventListener('click', () => {
      if (state.currentModule === 'pm') {
        togglePmModal(true);
      } else if (state.currentModule === 'cm') {
        toggleCmModal(true);
      } else if (state.currentModule === 'engineering') {
        toggleEngModal(true);
      } else {
        state.editingTaskId = null;
        document.getElementById('addSiteModal').querySelector('.modal-title').textContent = 'Tambah Site Baru';
        document.getElementById('siteId').readOnly = false;
        DOM.addSiteForm.reset();
        toggleAddSiteModal(true);
      }
    });
    DOM.addSiteClose.addEventListener('click', () => toggleAddSiteModal(false));
    DOM.addSiteModalOverlay.addEventListener('click', () => toggleAddSiteModal(false));

    // -- Engineering Report Dynamic Photos --
    const btnAddEngPhoto = document.getElementById('btnAddEngPhoto');
    const engPhotoList = document.getElementById('engPhotoList');
    if (btnAddEngPhoto && engPhotoList) {
      btnAddEngPhoto.onclick = () => {
        const row = document.createElement('div');
        row.className = 'eng-photo-row';
        row.style.cssText = 'display: grid; grid-template-columns: 1fr 1fr; gap: 10px;';
        row.innerHTML = `
          <div class="photo-upload-btn" data-label="Sebelum" style="background: #f0fdfa; border: 2px dashed #67e8f9; border-radius: 12px; padding: 24px 8px; text-align: center; cursor: pointer; transition: all 0.2s; position: relative; overflow: hidden;">
            <span class="material-icons" style="font-size: 28px; color: #0891B2; display: block; margin-bottom: 4px;">add_a_photo</span>
            <span style="font-size: 0.7rem; color: #0891B2; font-weight: 600;">Foto Sebelum</span>
          </div>
          <div class="photo-upload-btn" data-label="Sesudah" style="background: #f0fdfa; border: 2px dashed #67e8f9; border-radius: 12px; padding: 24px 8px; text-align: center; cursor: pointer; transition: all 0.2s; position: relative; overflow: hidden;">
            <span class="material-icons" style="font-size: 28px; color: #0891B2; display: block; margin-bottom: 4px;">add_a_photo</span>
            <span style="font-size: 0.7rem; color: #0891B2; font-weight: 600;">Foto Sesudah</span>
          </div>
        `;
        engPhotoList.appendChild(row);
      };
    }

    // Smart Coordinate Formatter
    const coordsInput = document.getElementById('coordinates');
    if (coordsInput) {
      coordsInput.addEventListener('input', (e) => {
        let val = e.target.value;
        // 1. Ganti koma (ID decimal) jadi titik
        val = val.replace(/,/g, '.');
        // 2. Jika ada dua angka dipisahkan spasi, beri satu koma di tengah
        // Tapi jangan ganggu jika user sedang mengetik angka kedua
        if (val.match(/-?\d+\.\d+\s+-?\d+/)) {
          val = val.replace(/\s+/g, ', ');
        }
        e.target.value = val;
      });

      coordsInput.addEventListener('blur', (e) => {
        let val = e.target.value.trim();
        if (!val) return;

        // Bersihkan karakter aneh (hanya angka, titik, koma, minus, spasi)
        val = val.replace(/[^\d.,\-\s]/g, '');

        // Jika formatnya "lat lng" (tanpa koma), tambahkan koma
        if (!val.includes(',') && val.includes(' ')) {
          val = val.replace(/\s+/g, ', ');
        }

        // Perbaiki titik yang nempel di koma (misal "1.23., 4.56" -> "1.23, 4.56")
        val = val.replace(/\.,/g, ',').replace(/,\./g, ', ');

        // Pastikan hanya ada satu koma pemisah
        const parts = val.split(',').map(p => p.trim()).filter(p => p !== '');
        if (parts.length >= 2) {
          e.target.value = `${parts[0]}, ${parts[1]}`;
        } else {
          e.target.value = val;
        }
      });
    }

    DOM.btnSaveProgress.addEventListener('click', saveSurveyProgress);
    DOM.btnSubmitSurvey.addEventListener('click', async () => {
      if (!state.activeTask) return;

      const taskId = state.activeTask.id;
      showSnackbar('⏳ Mengirim laporan ke server...');

      try {
        // 1. Update status di DB menjadi Approval
        const res = await API.updateTask(taskId, { status: 'approval' });

        if (res.success) {
          // 2. Bersihkan draft lokal karena tugas sudah selesai
          localStorage.removeItem(`onsite_draft_${taskId}`);

          showSnackbar('🚀 Laporan terkirim! Membuka Approval...');

          // 3. Close modals
          toggleSurveyModal(false);
          toggleReportModal(false);

          // 4. Pindah otomatis ke tab Approval untuk melihat hasilnya
          setTimeout(() => {
            setActiveTab('approval');
            // Sedikit haptic feedback jika didukung
            if (window.navigator.vibrate) window.navigator.vibrate([30, 50, 30]);
          }, 500);
        }
      } catch (err) {
        console.error('Submit report error:', err);
        showSnackbar('❌ Gagal kirim laporan: ' + err.message);
      }
    });

    DOM.addSiteForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(DOM.addSiteForm);
      const isEditing = !!state.editingTaskId;

      const siteData = {
        id: formData.get('siteId'),
        title: formData.get('locationName'),
        description: `Desa: ${formData.get('village')}, Kecamatan: ${formData.get('district')}, Kabupaten: ${formData.get('regency')}, Provinsi: ${formData.get('province')}`,
        status: 'progress',
        priority: 'normal',
        assignee: 'Administrator',
        location: {
          lat: parseFloat(formData.get('coordinates').split(',')[0]) || 0,
          lng: parseFloat(formData.get('coordinates').split(',')[1]) || 0,
          name: formData.get('locationName')
        },
        reportStatus: 'Accept',
        planDate: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
        distance: '0 km away'
      };

      if (!isEditing) {
        siteData.subId = 'OS.ONSITE.O.' + Math.floor(Math.random() * 1000).toString().padStart(4, '0');
      }

      try {
        let res;
        if (isEditing) {
          res = await API.updateTask(state.editingTaskId, siteData);
        } else {
          res = await API.createTask(siteData);
        }

        if (res.success) {
          showSnackbar(isEditing ? '✅ Site berhasil diperbarui!' : '✅ Site baru berhasil ditambahkan!');
          toggleAddSiteModal(false);
          DOM.addSiteForm.reset();
          state.editingTaskId = null;
          loadTasks();
        }
      } catch (err) {
        console.error('Submit error:', err);
        showSnackbar('❌ Error: ' + (err.message || 'Server error'));
      }
    });

    // Snackbar dismiss
    DOM.snackbarAction.addEventListener('click', () => {
      DOM.snackbar.classList.remove('active');
    });

    // Keyboard shortcut: ESC to close overlays
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (DOM.engBAModal && DOM.engBAModal.classList.contains('active')) toggleEngBAModal(false);
        else if (DOM.engModal && DOM.engModal.classList.contains('active')) toggleEngModal(false);
        else if (DOM.cmModal && DOM.cmModal.classList.contains('active')) toggleCmModal(false);
        else if (DOM.pmModal && DOM.pmModal.classList.contains('active')) togglePmModal(false);
        else if (state.isModalOpen) toggleModal(false);
        else if (DOM.addSiteModal.classList.contains('active')) toggleAddSiteModal(false);
        else if (state.isFilterOpen) toggleFilter(false);
        else if (state.isSortOpen) toggleSort(false);
        else if (state.isDrawerOpen) toggleDrawer(false);
        else if (state.isSearchOpen) toggleSearch(false);
      }
    });

    // Swipe gesture for drawer (touch)
    let touchStartX = 0;
    document.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
    });

    document.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].clientX;
      const diff = touchEndX - touchStartX;

      // Swipe right to open drawer (from left edge)
      if (touchStartX < 30 && diff > 80 && !state.isDrawerOpen) {
        toggleDrawer(true);
      }
      // Swipe left to close drawer
      if (diff < -80 && state.isDrawerOpen) {
        toggleDrawer(false);
      }
    });

    // Window resize: update tab indicator
    window.addEventListener('resize', () => {
      updateTabIndicator();
    });

    // Theme Switchers
    $$('.theme-chip').forEach(chip => {
      chip.addEventListener('click', () => setTheme(chip.dataset.theme));
    });

    if (DOM.settingsModalClose) {
      DOM.settingsModalClose.addEventListener('click', () => {
        DOM.settingsModal.classList.remove('active');
        DOM.settingsModalOverlay.classList.remove('active');
      });
    }
    if (DOM.settingsModalOverlay) {
      DOM.settingsModalOverlay.addEventListener('click', () => {
        DOM.settingsModal.classList.remove('active');
        DOM.settingsModalOverlay.classList.remove('active');
      });
    }

    // PM Modal Close/Overlay
    if (DOM.pmModalClose) {
      DOM.pmModalClose.addEventListener('click', () => {
        togglePmModal(false);
      });
    }
    if (DOM.pmModalOverlay) {
      DOM.pmModalOverlay.addEventListener('click', () => togglePmModal(false));
    }

    // PM Form Submit
    if (DOM.pmForm) {
      DOM.pmForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(DOM.pmForm);

        const coords = (formData.get('pmCoordinates') || '').split(',');
        const schedDate = formData.get('pmScheduleDate');
        const formatted = schedDate ? new Date(schedDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

        const pmData = {
          id: formData.get('pmSiteId'),
          title: formData.get('pmLocationName'),
          description: `[PM] WO: ${formData.get('pmWoNumber')}, Jenis: ${formData.get('pmType')}, Teknisi: ${formData.get('pmTechnician')}, Desa: ${formData.get('pmVillage') || '-'}, Kecamatan: ${formData.get('pmDistrict') || '-'}, Kabupaten: ${formData.get('pmRegency') || '-'}, Provinsi: ${formData.get('pmProvince') || '-'}${formData.get('pmNotes') ? ', Catatan: ' + formData.get('pmNotes') : ''}`,
          status: 'progress',
          priority: 'medium',
          assignee: formData.get('pmTechnician') || 'Administrator',
          location: {
            lat: parseFloat(coords[0]) || 0,
            lng: parseFloat(coords[1]) || 0,
            name: formData.get('pmLocationName')
          },
          subId: 'PM.' + (formData.get('pmWoNumber') || 'WO-' + Date.now()),
          reportStatus: 'Accept',
          planDate: formatted,
          distance: '0 km away'
        };

        try {
          const res = await API.createTask(pmData);
          if (res.success) {
            showSnackbar('✅ Work Order PM berhasil ditambahkan!');
            togglePmModal(false);
            DOM.pmForm.reset();
            loadTasks();
          }
        } catch (err) {
          console.error('PM Submit error:', err);
          showSnackbar('❌ Error: ' + (err.message || 'Server error'));
        }
      });
    }

    // CM Modal Close/Overlay
    if (DOM.cmModalClose) {
      DOM.cmModalClose.addEventListener('click', () => {
        toggleCmModal(false);
      });
    }
    if (DOM.cmModalOverlay) {
      DOM.cmModalOverlay.addEventListener('click', () => toggleCmModal(false));
    }

    // CM Form Submit
    if (DOM.cmForm) {
      DOM.cmForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(DOM.cmForm);

        const coords = (formData.get('cmCoordinates') || '').split(',');
        const reportDate = formData.get('cmReportDate');
        const formatted = reportDate ? new Date(reportDate).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

        const cmData = {
          id: formData.get('cmSiteId'),
          title: formData.get('cmLocationName'),
          description: `[CM] Tiket: ${formData.get('cmTicketNumber')}, Gangguan: ${formData.get('cmType')}, Teknisi: ${formData.get('cmTechnician')}, Desa: ${formData.get('cmVillage') || '-'}, Kecamatan: ${formData.get('cmDistrict') || '-'}, Kabupaten: ${formData.get('cmRegency') || '-'}, Provinsi: ${formData.get('cmProvince') || '-'}, Detail: ${formData.get('cmDescription') || '-'}`,
          status: 'progress',
          priority: formData.get('cmPriority') || 'high',
          assignee: formData.get('cmTechnician') || 'Administrator',
          location: {
            lat: parseFloat(coords[0]) || 0,
            lng: parseFloat(coords[1]) || 0,
            name: formData.get('cmLocationName')
          },
          subId: 'CM.' + (formData.get('cmTicketNumber') || 'TT-' + Date.now()),
          reportStatus: 'Accept',
          planDate: formatted,
          distance: '0 km away'
        };

        try {
          const res = await API.createTask(cmData);
          if (res.success) {
            showSnackbar('✅ Tiket CM berhasil ditambahkan!');
            toggleCmModal(false);
            DOM.cmForm.reset();
            loadTasks();
          }
        } catch (err) {
          console.error('CM Submit error:', err);
          showSnackbar('❌ Error: ' + (err.message || 'Server error'));
        }
      });
    }

    // Engineering Modal Close/Overlay
    if (DOM.engModalClose) {
      DOM.engModalClose.addEventListener('click', () => {
        toggleEngModal(false);
      });
    }
    if (DOM.engModalOverlay) {
      DOM.engModalOverlay.addEventListener('click', () => toggleEngModal(false));
    }

    // ============================================================
    // Engineering Embedded Map (Leaflet + Nominatim / OSM)
    // ============================================================
    (function initEngMap() {
      const searchInput = document.getElementById('engLocationSearch');
      const gpsBtn = document.getElementById('btnGetEngLocation');
      const mapContainer = document.getElementById('engMapContainer');
      const coordsHidden = document.getElementById('engCoordinates');
      const coordsDisplay = document.getElementById('engCoordsDisplay');
      const statusEl = document.getElementById('engLocationStatus');
      const locationName = document.getElementById('engLocationName');
      const addressField = document.getElementById('engAddress');

      if (!mapContainer || !gpsBtn) return;

      let engMap = null;
      let engMarker = null;
      let nominatimTimer = null;

      // Center default: Monas, Jakarta
      const DEFAULT_LAT = -6.175392;
      const DEFAULT_LNG = 106.827153;

      function setStatus(type, msg) {
        if (!statusEl) return;
        if (type === 'hidden') { statusEl.style.display = 'none'; return; }
        const styles = {
          success: 'background:#dcfce7; color:#166534; border:1px solid #bbf7d0;',
          error: 'background:#fee2e2; color:#991b1b; border:1px solid #fecaca;',
          loading: 'background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd;'
        };
        const icons = { success: 'check_circle', error: 'location_off', loading: 'sync' };
        statusEl.style.cssText = `display:flex; align-items:center; gap:6px; padding:6px 10px; border-radius:6px; font-size:0.75rem; font-weight:600; margin-bottom:10px; ${styles[type]}`;
        statusEl.innerHTML = `<span class="material-icons ${type === 'loading' ? 'rotating' : ''}" style="font-size:16px;">${icons[type]}</span>${msg}`;
      }

      function updateCoords(lat, lng) {
        const val = `${parseFloat(lat).toFixed(6)}, ${parseFloat(lng).toFixed(6)}`;
        if (coordsHidden) coordsHidden.value = val;
        if (coordsDisplay) { coordsDisplay.style.display = 'block'; coordsDisplay.textContent = '📍 ' + val; }
      }

      function revGeocode(lat, lng) {
        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`, {
          headers: { 'Accept-Language': 'id', 'User-Agent': 'OnsiteApp/3' }
        })
          .then(r => r.json())
          .then(data => {
            if (data && data.display_name) {
              const addr = data.display_name;
              // Always update address field to follow the map
              if (addressField) addressField.value = addr;

              // For location name, we update if it's empty or has a generic value
              if (locationName) {
                const shortName = data.name || data.address?.suburb || data.address?.city_district || data.address?.city || addr.split(',')[0];
                if (!locationName.value || locationName.value === 'Lokasi Baru' || locationName.value.length < 3) {
                  locationName.value = shortName;
                }
              }
              if (searchInput) searchInput.value = addr.substring(0, 80);
              setStatus('success', 'Lokasi teridentifikasi ✓');
            }
          })
          .catch(() => { });
      }

      window._initEngMapCore = function () {
        if (engMap || typeof L === 'undefined') return;

        try {
          engMap = L.map('engMapContainer', {
            zoomControl: true,
            tap: true,
            dragging: false, // Lock dragging by default
            scrollWheelZoom: false, // Lock scroll zoom by default
            touchZoom: true
          }).setView([DEFAULT_LAT, DEFAULT_LNG], 13);

          // Enable map controls only after click
          engMap.on('click', () => {
            if (!engMap.dragging.enabled()) {
              engMap.dragging.enable();

              // UI Feedback: Icon instead of text
              const hint = document.getElementById('engMapHint');
              const activeIcon = document.getElementById('engMapActiveIcon');
              if (hint) hint.style.display = 'none';
              if (activeIcon) {
                activeIcon.style.display = 'block';
                setTimeout(() => activeIcon.style.opacity = '1', 10);
              }
            }
          });

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 19
          }).addTo(engMap);

          const customIcon = L.divIcon({
            html: `<div style="background:#0891B2;width:18px;height:18px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 18],
            popupAnchor: [0, -20],
            className: ''
          });

          engMarker = L.marker([DEFAULT_LAT, DEFAULT_LNG], { icon: customIcon, draggable: true }).addTo(engMap);

          engMap.on('click', (e) => {
            const { lat, lng } = e.latlng;
            engMarker.setLatLng([lat, lng]);
            updateCoords(lat, lng);
            revGeocode(lat, lng);
          });

          engMarker.on('dragend', () => {
            const { lat, lng } = engMarker.getLatLng();
            updateCoords(lat, lng);
            revGeocode(lat, lng);
          });

          // Kickstart map tiles
          setTimeout(() => engMap.invalidateSize(), 300);
        } catch (e) {
          console.error('Leaflet init error:', e);
          setStatus('error', 'Gagal memuat peta. Cek koneksi.');
        }
      };

      function flyToAndPin(lat, lng, zoom) {
        if (!engMap) window._initEngMapCore();
        if (!engMap) return;

        engMarker.setLatLng([lat, lng]);
        engMap.flyTo([lat, lng], zoom || 16, { duration: 1.2 });
        updateCoords(lat, lng);

        // Multiple invalidateSize calls to ensure it captures the end of CSS transitions
        setTimeout(() => engMap.invalidateSize(), 50);
        setTimeout(() => engMap.invalidateSize(), 300);
        setTimeout(() => engMap.invalidateSize(), 800);
      }

      // ---------- GPS button ----------
      gpsBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
          setStatus('error', 'GPS tidak didukung browser');
          return;
        }
        setStatus('loading', 'Mencari sinyal GPS...');
        window._initEngMapCore();

        gpsBtn.disabled = true;

        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const lat = pos.coords.latitude;
            const lng = pos.coords.longitude;
            flyToAndPin(lat, lng, 17);
            gpsBtn.disabled = false;
            gpsBtn.style.background = '#059669';
            gpsBtn.innerHTML = '<span class="material-icons" style="font-size:18px;">check_circle</span> OK';
            setStatus('success', 'Lokasi GPS didapatkan ✓');
            revGeocode(lat, lng);
          },
          (err) => {
            let userMsg = 'GPS gagal: ' + err.message;
            if (err.message.includes('secure origin') || err.message.includes('Secure Origin')) {
              userMsg = '⚠️ GPS Ditolak! Fitur GPS otomatis memerlukan koneksi HTTPS atau "localhost". Anda tetap bisa memilih lokasi dengan mengetuk peta secara manual.';
            } else if (err.code === 1) {
              userMsg = '⚠️ Izin Lokasi Ditolak! Silakan aktifkan izin lokasi pada browser Anda.';
            } else if (err.code === 3) {
              userMsg = '⚠️ Waktu Habis! Tidak dapat menemukan sinyal GPS. Silakan coba lagi atau pilih manual.';
            }

            setStatus('error', userMsg);
            gpsBtn.disabled = false;
            gpsBtn.innerHTML = '<span class="material-icons" style="font-size:18px;">my_location</span> GPS';
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
      });

      // ---------- Text search ----------
      searchInput.addEventListener('input', () => {
        clearTimeout(nominatimTimer);
        const q = searchInput.value.trim();
        if (q.length < 3) { setStatus('hidden', ''); return; }

        setStatus('loading', 'Mencari...');
        nominatimTimer = setTimeout(() => {
          fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=id`, {
            headers: { 'Accept-Language': 'id', 'User-Agent': 'OnsiteApp/3' }
          })
            .then(r => r.json())
            .then(results => {
              if (results && results.length > 0) {
                const place = results[0];
                const lat = parseFloat(place.lat);
                const lng = parseFloat(place.lon);
                flyToAndPin(lat, lng, 16);
                // Aggressively update location name and address when searching
                if (locationName) locationName.value = place.name || q;
                if (addressField) addressField.value = place.display_name;
                setStatus('success', 'Lokasi ditemukan ✓');
              } else {
                setStatus('error', '⚠️ Alamat tidak ditemukan');
              }
            })
            .catch(() => setStatus('error', '❌ Layanan pencarian offline'));
        }, 500);
      });

      // ---------- Modal Integration ----------
      window._resetEngMap = function () {
        if (!engMap) {
          window._initEngMapCore();
        } else {
          engMarker.setLatLng([DEFAULT_LAT, DEFAULT_LNG]);
          engMap.setView([DEFAULT_LAT, DEFAULT_LNG], 13);
          // Re-lock map on reset
          if (engMap.dragging) engMap.dragging.disable();
          if (engMap.scrollWheelZoom) engMap.scrollWheelZoom.disable();

          const hint = document.getElementById('engMapHint');
          const activeIcon = document.getElementById('engMapActiveIcon');
          if (hint) hint.style.display = 'block';
          if (activeIcon) {
            activeIcon.style.opacity = '0';
            setTimeout(() => activeIcon.style.display = 'none', 300);
          }
          // Crucial for modal visibility
          setTimeout(() => engMap.invalidateSize(), 100);
          setTimeout(() => engMap.invalidateSize(), 400);
          setTimeout(() => engMap.invalidateSize(), 1000);
        }
        if (coordsHidden) coordsHidden.value = '';
        if (coordsDisplay) coordsDisplay.style.display = 'none';
        if (searchInput) searchInput.value = '';
        if (locationName) locationName.value = '';
        if (addressField) addressField.value = '';
        if (statusEl) statusEl.style.display = 'none';

        // Reset dynamic photos - keep only first row
        const engPhotoList = document.getElementById('engPhotoList');
        if (engPhotoList) {
          const rows = engPhotoList.querySelectorAll('.eng-photo-row');
          for (let i = 1; i < rows.length; i++) rows[i].remove();
          // Clear images in first row
          engPhotoList.querySelectorAll('.captured-preview').forEach(img => img.remove());
          engPhotoList.querySelectorAll('.material-icons').forEach(ico => ico.style.display = 'block');
        }

        gpsBtn.disabled = false;
        gpsBtn.style.background = '#0891B2';
        gpsBtn.innerHTML = '<span class="material-icons" style="font-size:18px;">my_location</span> GPS';
      };
    })();

    // Engineering History Buttons
    if (DOM.btnViewEngHistory) {
      DOM.btnViewEngHistory.addEventListener('click', () => {
        toggleEngHistoryModal(true);
        loadEngineeringReports();
      });
    }
    if (DOM.engHistoryClose) {
      DOM.engHistoryClose.addEventListener('click', () => toggleEngHistoryModal(false));
    }
    if (DOM.engHistoryOverlay) {
      DOM.engHistoryOverlay.addEventListener('click', () => toggleEngHistoryModal(false));
    }

    // Engineering Form Submit
    if (DOM.engForm) {
      DOM.engForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(DOM.engForm);
        if (!formData.get('engEngineerName') || !formData.get('engLocationName')) {
          showSnackbar('⚠️ Nama Teknisi dan Lokasi wajib diisi.');
          return;
        }
        toggleEngModal(false);
        toggleEngBAModal(true);
      });
    }

    // BA Modal Handlers
    if (DOM.engBAClose) {
      DOM.engBAClose.addEventListener('click', () => {
        toggleEngBAModal(false);
        toggleEngModal(true);
      });
    }

    if (DOM.btnClearSigTech) {
      DOM.btnClearSigTech.addEventListener('click', () => state.sigPadTech && state.sigPadTech.clear());
    }

    if (DOM.btnClearSigPIC) {
      DOM.btnClearSigPIC.addEventListener('click', () => state.sigPadPIC && state.sigPadPIC.clear());
    }

    // Engineering BA Submission - Expose as global to bypass any pointer-events/listener issues
    window.submitEngineeringBA = async function () {
      try {
        // Fallback checks
        const baPICPrintName = document.getElementById('baPICPrintName');
        const engForm = document.getElementById('engForm');
        const btnSubmit = document.getElementById('btnFinalSubmitBA');
        const baReportId = document.getElementById('baReportId');

        if (!baPICPrintName || !baPICPrintName.value.trim()) {
          showSnackbar('⚠️ Nama PIC/Customer wajib diisi!');
          if (baPICPrintName) baPICPrintName.focus();
          return;
        }

        if (state.sigPadPIC && state.sigPadPIC.isEmpty()) {
          showSnackbar('⚠️ Tanda Tangan PIC wajib diisi!');
          return;
        }

        showSnackbar('⏳ Menyimpan Berita Acara...');
        if (btnSubmit) {
          btnSubmit.innerHTML = 'Menyimpan...';
          btnSubmit.disabled = true;
        }

        let formData = new FormData();
        if (engForm) formData = new FormData(engForm);

        const reportId = baReportId ? baReportId.textContent.replace('ID: ', '').trim() : 'ENG-' + Date.now();
        const coordsStr = formData.get('engCoordinates') || '0,0';
        const coords = coordsStr.split(',');

        // Get photos
        let photoBefore = null;
        let photoAfter = null;
        const firstRow = document.querySelector('.eng-photo-row');
        if (firstRow) {
          const bImg = firstRow.querySelector('.photo-upload-btn[data-label="Sebelum"] .captured-preview');
          const aImg = firstRow.querySelector('.photo-upload-btn[data-label="Sesudah"] .captured-preview');
          if (bImg) photoBefore = bImg.src;
          if (aImg) photoAfter = aImg.src;
        }

        const engData = {
          reportId: reportId,
          engineerName: formData.get('engEngineerName') || '',
          locationName: formData.get('engLocationName') || '',
          address: formData.get('engAddress') || '',
          team: formData.get('engTeam') || '',
          activityType: formData.get('engActivityType') || '',
          timeStart: formData.get('engTimeStart') || '',
          timeEnd: formData.get('engTimeEnd') || '',
          description: formData.get('engDescription') || '',
          equipment: formData.get('engEquipment') || '',
          status: formData.get('engStatus') || '',
          notes: formData.get('engNotes') || '',
          lat: parseFloat(coords[0]) || 0,
          lng: parseFloat(coords[1]) || 0,
          photoBefore: photoBefore,
          photoAfter: photoAfter,
          signatureTechnician: state.sigPadTech ? state.sigPadTech.toDataURL() : null,
          signaturePic: state.sigPadPIC ? state.sigPadPIC.toDataURL() : null,
          picName: baPICPrintName.value.trim()
        };

        const res = await API.createEngineeringReport(engData);
        if (res.success) {
          showSnackbar('✅ Berita Acara berhasil disimpan!');

          if (engForm) engForm.reset();
          loadTasks(); // Update main dashboard

          // Re-fetch the saved report to display it
          const refreshRes = await API.getEngineeringReport(reportId);
          if (refreshRes.success && refreshRes.data) {
            openEngineeringBA(refreshRes.data, true);
          } else {
            toggleEngBAModal(false);
            toggleEngHistoryModal(true);
            loadEngineeringReports();
          }
        } else {
          throw new Error(res.error || 'Gagal menyimpan ke database');
        }
      } catch (err) {
        console.error('Final Submission Error:', err);
        showSnackbar('❌ Error: ' + err.message);
      } finally {
        const btnSubmit = document.getElementById('btnFinalSubmitBA');
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = '<span class="material-icons">verified_user</span> SIMPAN BERITA ACARA';
        }
      }
    };
  }

  function toggleAddSiteModal(open) {
    if (open) {
      DOM.addSiteModal.classList.add('active');
      DOM.addSiteModalOverlay.classList.add('active');
      DOM.siteId.focus();
    } else {
      DOM.addSiteModal.classList.remove('active');
      DOM.addSiteModalOverlay.classList.remove('active');
    }
  }

  function togglePmModal(open) {
    if (open) {
      DOM.pmModal.classList.add('active');
      DOM.pmModalOverlay.classList.add('active');
      document.getElementById('pmSiteId').focus();
    } else {
      DOM.pmModal.classList.remove('active');
      DOM.pmModalOverlay.classList.remove('active');
    }
  }

  function toggleCmModal(open) {
    if (open) {
      DOM.cmModal.classList.add('active');
      DOM.cmModalOverlay.classList.add('active');
      document.getElementById('cmSiteId').focus();
    } else {
      DOM.cmModal.classList.remove('active');
      DOM.cmModalOverlay.classList.remove('active');
    }
  }

  function toggleEngModal(open) {
    if (open) {
      DOM.engModal.classList.add('active');
      DOM.engModalOverlay.classList.add('active');

      // Reset form and map state for fresh report
      if (DOM.engForm) DOM.engForm.reset();
      if (window._resetEngMap) window._resetEngMap();

      // Focus location search
      const locSearch = document.getElementById('engLocationSearch');
      if (locSearch) setTimeout(() => locSearch.focus(), 300);

      // Auto-set timestamp
      const tsEl = document.getElementById('engTimestamp');
      if (tsEl) {
        const now = new Date();
        tsEl.textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) + ' • ' + now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      }
      // Auto-set date field to today
      const dateField = document.getElementById('engDate');
      if (dateField && !dateField.value) {
        dateField.value = new Date().toISOString().split('T')[0];
      }
    } else {
      DOM.engModal.classList.remove('active');
      DOM.engModalOverlay.classList.remove('active');
    }
  }

  function toggleEngBAModal(open, reportData = null, readonly = false) {
    if (open) {
      DOM.engBAModalOverlay.classList.add('active');
      DOM.engBAModal.classList.add('active');

      const resizeCanvas = (canvas, pad) => {
        const ratio = Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        canvas.getContext("2d").scale(ratio, ratio);
        pad.clear();
      };

      // Set visibility of controls
      if (readonly) {
        if (DOM.btnFinalSubmitBA) DOM.btnFinalSubmitBA.style.display = 'none';
        if (DOM.btnClearSigTech) DOM.btnClearSigTech.style.display = 'none';
        if (DOM.btnClearSigPIC) DOM.btnClearSigPIC.style.display = 'none';
        if (DOM.baPICPrintName) DOM.baPICPrintName.readOnly = true;
      } else {
        if (DOM.btnFinalSubmitBA) DOM.btnFinalSubmitBA.style.display = 'flex';
        if (DOM.btnClearSigTech) DOM.btnClearSigTech.style.display = 'block';
        if (DOM.btnClearSigPIC) DOM.btnClearSigPIC.style.display = 'block';
        if (DOM.baPICPrintName) DOM.baPICPrintName.readOnly = false;
      }

      // Initialize pads if they don't exist
      if (typeof SignaturePad !== 'undefined') {
        if (!state.sigPadTech) state.sigPadTech = new SignaturePad(DOM.sigTechnician, { penColor: '#1e293b' });
        if (!state.sigPadPIC) state.sigPadPIC = new SignaturePad(DOM.sigPIC, { penColor: '#1e293b' });

        // Ensure canvas resize happens after layout
        requestAnimationFrame(() => {
          resizeCanvas(DOM.sigTechnician, state.sigPadTech);
          resizeCanvas(DOM.sigPIC, state.sigPadPIC);

          if (readonly) {
            state.sigPadTech.off();
            state.sigPadPIC.off();
            if (reportData && reportData.signature_technician) state.sigPadTech.fromDataURL(reportData.signature_technician);
            if (reportData && reportData.signature_pic) state.sigPadPIC.fromDataURL(reportData.signature_pic);
          } else {
            state.sigPadTech.on();
            state.sigPadPIC.on();
            state.sigPadTech.clear();
            state.sigPadPIC.clear();
          }
        });
      }

      if (reportData) {
        // RENDER FROM DATABASE
        DOM.baReportId.textContent = 'ID: ' + reportData.report_id;
        DOM.baTechnician.textContent = reportData.engineer_name || '--';
        DOM.baLocation.textContent = reportData.location_name || '--';
        DOM.baActivity.textContent = reportData.activity_type || '--';
        DOM.baStatus.textContent = reportData.status || '--';
        DOM.baDescription.textContent = reportData.description || 'Tidak ada detail.';
        DOM.baGeneratedTime.textContent = new Date(reportData.created_at).toLocaleString('id-ID');

        const city = reportData.location_name?.split(' ')[0] || 'Jakarta';
        const dateStr = new Date(reportData.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
        DOM.baFullDateLocation.textContent = `${city}, ${dateStr}`;
        DOM.baTechnicianPrintName.textContent = (reportData.engineer_name || '--').toUpperCase();
        DOM.baPICPrintName.value = reportData.pic_name || '';

        DOM.baPhotoBeforeContainer.innerHTML = reportData.photo_before ? `<img src="${reportData.photo_before}" style="width:100%; height:100%; object-fit:cover;">` : '<span class="material-icons" style="color: #cbd5e1; font-size: 32px;">image</span>';
        DOM.baPhotoAfterContainer.innerHTML = reportData.photo_after ? `<img src="${reportData.photo_after}" style="width:100%; height:100%; object-fit:cover;">` : '<span class="material-icons" style="color: #cbd5e1; font-size: 32px;">image</span>';

        if (state.sigPadTech && reportData.signature_technician) state.sigPadTech.fromDataURL(reportData.signature_technician);
        if (state.sigPadPIC && reportData.signature_pic) state.sigPadPIC.fromDataURL(reportData.signature_pic);

      } else {
        // RENDER FROM FORM (Fresh BA)
        const formData = new FormData(DOM.engForm);
        const now = new Date();
        DOM.baReportId.textContent = 'ID: ENG-' + Date.now();
        DOM.baTechnician.textContent = formData.get('engEngineerName') || '--';
        DOM.baLocation.textContent = formData.get('engLocationName') || '--';
        DOM.baActivity.textContent = formData.get('engActivityType') || '--';
        DOM.baStatus.textContent = formData.get('engStatus') || '--';
        DOM.baDescription.textContent = formData.get('engDescription') || 'Tidak ada detail.';
        DOM.baGeneratedTime.textContent = now.toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

        const city = formData.get('engLocationName')?.split(' ')[0] || 'Jakarta';
        const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
        if (DOM.baFullDateLocation) DOM.baFullDateLocation.textContent = `${city}, ${dateStr}`;
        if (DOM.baTechnicianPrintName) DOM.baTechnicianPrintName.textContent = (formData.get('engEngineerName') || 'NAMA TEKNISI').toUpperCase();
        if (DOM.baPICPrintName) DOM.baPICPrintName.value = '';

        const engPhotoList = document.getElementById('engPhotoList');
        if (engPhotoList) {
          const rows = engPhotoList.querySelectorAll('.eng-photo-row');
          if (rows.length > 0) {
            const firstRow = rows[0];
            const beforeImg = firstRow.querySelector('.photo-upload-btn[data-label="Sebelum"] .captured-preview');
            const afterImg = firstRow.querySelector('.photo-upload-btn[data-label="Sesudah"] .captured-preview');

            DOM.baPhotoBeforeContainer.innerHTML = beforeImg ? `<img src="${beforeImg.src}" style="width:100%; height:100%; object-fit:cover;">` : '<span class="material-icons" style="color: #cbd5e1; font-size: 32px;">image</span>';
            DOM.baPhotoAfterContainer.innerHTML = afterImg ? `<img src="${afterImg.src}" style="width:100%; height:100%; object-fit:cover;">` : '<span class="material-icons" style="color: #cbd5e1; font-size: 32px;">image</span>';
          }
        }
      }
    } else {
      DOM.engBAModalOverlay.classList.remove('active');
      DOM.engBAModal.classList.remove('active');
    }
  }

  function openEngineeringBA(reportData, readonly = false) {
    toggleEngBAModal(true, reportData, readonly);
  }

  function toggleEngHistoryModal(open) {
    if (open) {
      DOM.engHistoryModal.classList.add('active');
      DOM.engHistoryOverlay.classList.add('active');
    } else {
      DOM.engHistoryModal.classList.remove('active');
      DOM.engHistoryOverlay.classList.remove('active');
    }
  }

  async function loadEngineeringReports() {
    if (!DOM.engHistoryBody) return;

    DOM.engHistoryBody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px; color: #64748b;"><span class="material-icons rotating" style="font-size: 24px; vertical-align: middle; margin-right: 8px;">sync</span> Loading data...</td></tr>';
    DOM.engHistoryEmpty.style.display = 'none';

    try {
      const res = await API.getEngineeringReports();
      if (res.success && res.data.length > 0) {
        DOM.engHistoryBody.innerHTML = res.data.map(rep => `
          <tr>
            <td style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9;">
              <div style="font-weight: 600; color: #1e293b;">${new Date(rep.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })}</div>
              <div style="font-size: 0.65rem; color: #94a3b8;">${new Date(rep.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</div>
            </td>
            <td style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9;">
               <div style="font-weight: 600;">${rep.location_name}</div>
               <div style="font-size: 0.7rem; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px;">${rep.address || '-'}</div>
            </td>
            <td style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9; color: #334155;">${rep.engineer_name}</td>
            <td style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9; color: #334155;">${rep.activity_type}</td>
            <td style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9; color: #334155;">${rep.time_start} - ${rep.time_end}</td>
            <td style="padding: 12px 8px; border-bottom: 1px solid #f1f5f9;">
              <span style="display: inline-block; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 0.65rem; background: ${rep.status === 'Selesai' ? '#dcfce7' : '#fef9c3'}; color: ${rep.status === 'Selesai' ? '#166534' : '#854d0e'}; border: 1px solid ${rep.status === 'Selesai' ? '#bbf7d0' : '#fef08a'};">
                ${rep.status.toUpperCase()}
              </span>
            </td>
          </tr>
        `).join('');
      } else {
        DOM.engHistoryBody.innerHTML = '';
        DOM.engHistoryEmpty.style.display = 'flex';
      }
    } catch (err) {
      console.error('Fetch engineering reports error:', err);
      DOM.engHistoryBody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 40px; color: #ef4444;">❌ Gagal memuat data: ${err.message}</td></tr>`;
    }
  }


  function updateModuleStyles(module) {
    const header = document.getElementById('appHeader');
    const tabNav = document.getElementById('tabNav');
    const indicator = document.getElementById('tabIndicator');
    const fabAdd = document.getElementById('fabAddSite');
    const appTitle = document.getElementById('appTitle');

    if (!header || !tabNav || !fabAdd) return;

    // Reset styles then apply based on module
    header.style.background = '';
    tabNav.style.background = '';
    tabNav.style.boxShadow = '';
    if (indicator) indicator.style.background = '';
    header.querySelectorAll('.material-icons, .sort-icon').forEach(el => el.style.color = '');
    if (appTitle) {
      appTitle.style.color = '';
      appTitle.style.fontSize = '';
    }

    if (module === 'pm') {
      // Premium Two-Tone Amber
      header.style.background = 'linear-gradient(135deg, #d97706 0%, #92400e 100%)';
      tabNav.style.background = '#f59e0b';
      tabNav.style.boxShadow = '0 4px 12px rgba(217, 119, 6, 0.2)';
      if (indicator) indicator.style.background = '#ffffff';
      fabAdd.style.background = 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)';

      header.querySelectorAll('.material-icons, .sort-icon').forEach(el => el.style.color = '#ffffff');
      if (appTitle) {
        appTitle.style.color = '#ffffff';
        appTitle.style.fontSize = '1.1rem';
      }
      $$('.tab-item').forEach(item => {
        item.style.color = 'rgba(255, 255, 255, 0.7)';
        if (item.classList.contains('active')) item.style.color = '#ffffff';
      });
    } else if (module === 'cm') {
      // Premium Two-Tone Emerald
      header.style.background = 'linear-gradient(135deg, #059669 0%, #064e3b 100%)';
      tabNav.style.background = '#10b981';
      tabNav.style.boxShadow = '0 4px 12px rgba(5, 150, 105, 0.2)';
      if (indicator) indicator.style.background = '#ffffff';
      fabAdd.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';

      header.querySelectorAll('.material-icons, .sort-icon').forEach(el => el.style.color = '#ffffff');
      if (appTitle) {
        appTitle.style.color = '#ffffff';
        appTitle.style.fontSize = '1.1rem';
      }
      $$('.tab-item').forEach(item => {
        item.style.color = 'rgba(255, 255, 255, 0.7)';
        if (item.classList.contains('active')) item.style.color = '#ffffff';
      });
    } else if (module === 'engineering') {
      // Premium Two-Tone Cyan
      header.style.background = 'linear-gradient(135deg, #0891b2 0%, #155e75 100%)';
      tabNav.style.background = '#06b6d4';
      tabNav.style.boxShadow = '0 4px 12px rgba(6, 182, 212, 0.2)';
      if (indicator) indicator.style.background = '#ffffff';
      fabAdd.style.background = 'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)';

      header.querySelectorAll('.material-icons, .sort-icon').forEach(el => el.style.color = '#ffffff');
      if (appTitle) {
        appTitle.style.color = '#ffffff';
        appTitle.style.fontSize = '1.1rem';
      }
      $$('.tab-item').forEach(item => {
        item.style.color = 'rgba(255, 255, 255, 0.7)';
        if (item.classList.contains('active')) item.style.color = '#ffffff';
      });
    } else {
      // Original Indigo/Blue but cleaner
      header.style.background = 'linear-gradient(135deg, #312e81 0%, #1e1b4b 100%)';
      tabNav.style.background = '#4f46e5';
      if (indicator) indicator.style.background = '#ffffff';
      fabAdd.style.background = 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)';

      header.querySelectorAll('.material-icons, .sort-icon').forEach(el => el.style.color = '#ffffff');
      if (appTitle) {
        appTitle.style.color = '#ffffff';
        appTitle.style.fontSize = '1.2rem';
      }
      $$('.tab-item').forEach(item => {
        item.style.color = 'rgba(255, 255, 255, 0.7)';
        if (item.classList.contains('active')) item.style.color = '#ffffff';
      });
    }
  }

  // ============================================
  // Initialize App
  // ============================================
  function init() {
    updateStatusTime();
    setInterval(updateStatusTime, 30000);
    updateSystemStatus(); // Dynamic battery and network

    // Speed up dashboard entry FIRST - ensuring it works even if other initializations fail
    const btnEnter = document.getElementById('btnEnterDashboard');
    const landing = document.getElementById('landingScreen');
    const dashboardMenu = document.getElementById('dashboardMenuScreen');

    if (btnEnter && landing && dashboardMenu) {
      btnEnter.onclick = () => {
        // Fade out landing -> Show dashboard menu
        landing.style.opacity = '0';
        landing.style.transform = 'scale(1.1)';
        setTimeout(() => {
          landing.style.display = 'none';
          dashboardMenu.style.display = 'flex';
          requestAnimationFrame(() => { dashboardMenu.style.opacity = '1'; });
        }, 300);
      };

      btnEnter.addEventListener('touchstart', () => {
        if (window.navigator.vibrate) window.navigator.vibrate(10);
      }, { passive: true });
    }

    // Load Theme Preference
    const savedTheme = localStorage.getItem('onsite_theme') || 'light';
    setTheme(savedTheme);

    // Dashboard Menu Navigation
    if (dashboardMenu) {
      // Menu card click handlers
      dashboardMenu.querySelectorAll('.dashboard-menu-card').forEach(card => {
        // Hover animation
        card.addEventListener('mouseenter', () => { card.style.transform = 'translateY(-4px) scale(1.03)'; });
        card.addEventListener('mouseleave', () => { card.style.transform = 'translateY(0) scale(1)'; });

        card.addEventListener('click', () => {
          const menu = card.dataset.menu;
          if (menu === 'datasite') {
            state.currentModule = 'datasite';
            updateModuleStyles('datasite');
            const titleEl = document.getElementById('appTitle');
            if (titleEl) titleEl.textContent = 'Onsite v3.10.2';
            dashboardMenu.style.opacity = '0';
            setTimeout(() => {
              dashboardMenu.style.display = 'none';
              loadTasks();
            }, 400);
          } else if (menu === 'pm') {
            state.currentModule = 'pm';
            updateModuleStyles('pm');
            const titleEl = document.getElementById('appTitle');
            if (titleEl) titleEl.textContent = 'PM - Preventive Maintenance';
            dashboardMenu.style.opacity = '0';
            setTimeout(() => {
              dashboardMenu.style.display = 'none';
              loadTasks();
            }, 400);
          } else if (menu === 'cm') {
            state.currentModule = 'cm';
            updateModuleStyles('cm');
            const titleEl = document.getElementById('appTitle');
            if (titleEl) titleEl.textContent = 'CM - Corrective Maintenance';
            dashboardMenu.style.opacity = '0';
            setTimeout(() => {
              dashboardMenu.style.display = 'none';
              loadTasks();
            }, 400);
          } else if (menu === 'engineering') {
            state.currentModule = 'engineering';
            updateModuleStyles('engineering');
            const titleEl = document.getElementById('appTitle');
            if (titleEl) titleEl.textContent = 'Engineering Report';
            dashboardMenu.style.opacity = '0';
            setTimeout(() => {
              dashboardMenu.style.display = 'none';
              loadTasks();
            }, 400);
          } else {
            showSnackbar(`🚧 Menu "${card.querySelector('span:last-child').textContent}" akan segera hadir.`);
          }
        });
      });

      // Navbar link click handlers
      dashboardMenu.querySelectorAll('.nav-menu-link').forEach(link => {
        link.addEventListener('click', () => {
          // Update active state
          dashboardMenu.querySelectorAll('.nav-menu-link').forEach(l => {
            l.style.background = 'transparent';
            l.style.color = 'rgba(255,255,255,0.7)';
            l.classList.remove('active');
          });
          link.style.background = 'rgba(56,189,248,0.15)';
          link.style.color = '#38bdf8';
          link.classList.add('active');

          const menu = link.dataset.menu;
          if (menu === 'datasite') {
            dashboardMenu.style.opacity = '0';
            setTimeout(() => { dashboardMenu.style.display = 'none'; }, 400);
          } else {
            showSnackbar(`🚧 Menu "${link.textContent}" akan segera hadir.`);
          }
        });
      });

      // Logout button -> back to landing
      const btnLogout = document.getElementById('btnNavLogout');
      if (btnLogout) {
        btnLogout.addEventListener('click', () => {
          if (confirm('Apakah Anda yakin ingin keluar?')) {
            dashboardMenu.style.opacity = '0';
            setTimeout(() => {
              dashboardMenu.style.display = 'none';
              if (landing) {
                landing.style.display = 'flex';
                landing.style.opacity = '0';
                landing.style.transform = 'scale(1)';
                requestAnimationFrame(() => { landing.style.opacity = '1'; });
              }
            }, 400);
          }
        });
      }

      // Profile button
      const btnProfile = document.getElementById('btnNavProfile');
      if (btnProfile) {
        btnProfile.addEventListener('click', () => {
          showSnackbar('👤 Fitur Profile akan segera hadir.');
        });
      }
    }

    try {
      initEventListeners();
    } catch (e) {
      console.warn('⚠️ Some event listeners could not be initialized:', e.message);
    }

    // Initial position for tab indicator
    requestAnimationFrame(() => updateTabIndicator());

    // Apply persistent data immediately if exists
    if (state.persistentTasks.length > 0) {
      updateCounts(state.persistentCounts);
      renderTasks(state.persistentTasks, false);
    }

    // Load fresh data
    setActiveTab('progress');

    console.log('🚀 Onsite v3.10.2 ready');
  }

  // ============================================
  // Save / Load Progress
  // ============================================
  function saveSurveyProgress() {
    if (!state.activeTask) return;
    const taskId = state.activeTask.id;

    const progress = {
      techData: [],
      photos: [],
      timestamp: Date.now()
    };

    // 1. Collect Tech Data
    DOM.techItemsContainer.querySelectorAll('.doc-card').forEach((card, i) => {
      const input = card.querySelector('input[type="text"]');
      const na = card.querySelector('.na-checkbox');
      progress.techData.push({
        index: i,
        value: input ? input.value : '',
        isNA: na ? na.checked : false
      });
    });

    // 2. Collect Photos
    const collectFrom = (container, category) => {
      container.querySelectorAll('.upload-placeholder, .photo-upload-btn').forEach((btn, i) => {
        const img = btn.querySelector('.captured-preview');
        if (img) {
          progress.photos.push({
            category,
            index: i,
            dataUrl: img.src,
            wm: {
              l1: img.dataset.wm1,
              l2: img.dataset.wm2,
              l3: img.dataset.wm3,
              l4: img.dataset.wm4,
              l5: img.dataset.wm5,
              l6: img.dataset.wm6
            }
          });
        }

        const na = btn.closest('.doc-card')?.querySelector('.na-checkbox');
        if (na && na.checked) {
          progress.photos.push({ category, index: i, isNA: true });
        }
      });
    };

    collectFrom(DOM.snItemsContainer, 'SN');
    collectFrom(DOM.photoItemsContainer, 'Photo');
    collectFrom(DOM.docItemsContainer, 'Doc');

    localStorage.setItem(`onsite_draft_${taskId}`, JSON.stringify(progress));
    showSnackbar('✅ Progres berhasil disimpan!');
  }

  function loadSurveyProgress(taskId) {
    const saved = localStorage.getItem(`onsite_draft_${taskId}`);
    if (!saved) return;

    try {
      const progress = JSON.parse(saved);

      // 1. Restore Tech Data
      progress.techData.forEach(item => {
        const cards = DOM.techItemsContainer.querySelectorAll('.doc-card');
        const card = cards[item.index];
        if (card) {
          const input = card.querySelector('input[type="text"]');
          const na = card.querySelector('.na-checkbox');
          if (input) input.value = item.value;
          if (na) na.checked = item.isNA;
        }
      });

      // 2. Restore Photos
      progress.photos.forEach(item => {
        let container;
        if (item.category === 'SN') container = DOM.snItemsContainer;
        else if (item.category === 'Photo') container = DOM.photoItemsContainer;
        else if (item.category === 'Doc') container = DOM.docItemsContainer;

        if (container) {
          const btns = container.querySelectorAll('.upload-placeholder, .photo-upload-btn');
          const btn = btns[item.index];
          if (btn) {
            if (item.isNA) {
              const na = btn.closest('.doc-card')?.querySelector('.na-checkbox');
              if (na) na.checked = true;
            } else if (item.dataUrl) {
              // Menghindari duplikasi saat render ulang
              if (!btn.querySelector('.captured-preview')) {
                state.currentPhotoTarget = btn;
                displayCapturedPhoto(item.dataUrl);
                const img = btn.querySelector('.captured-preview');
                if (img && item.wm) {
                  img.dataset.wm1 = item.wm.l1;
                  img.dataset.wm2 = item.wm.l2;
                  img.dataset.wm3 = item.wm.l3;
                  img.dataset.wm4 = item.wm.l4;
                  img.dataset.wm5 = item.wm.l5;
                  img.dataset.wm6 = item.wm.l6;
                }
              }
            }
          }
        }
      });

      updateSummaryCounts();
    } catch (e) {
      console.error('Failed to load progress', e);
    }
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
