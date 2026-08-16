/**
 * Reproductor de video en español
 * Con selector de idioma y prioridad para audio en español
 */
const Player = (() => {
    // Proveedores configurados para español
    const CLEAN_PROVIDERS = [
        {
            name: "MultiEmbed Español",
            url: (id) => `https://multiembed.mov/?video_id=${id}&tmdb=1&audio_language=es`,
            timeout: 15000,
            verified: true,
            language: "es"
        },
        {
            name: "Embed.su Español",
            url: (id) => `https://embed.su/embed/movie/${id}?lang=es`,
            timeout: 15000,
            verified: true,
            language: "es"
        },
        {
            name: "VidLink Español",
            url: (id) => `https://vidlink.pro/movie/${id}?lang=es`,
            timeout: 15000,
            verified: true,
            language: "es"
        },
        {
            name: "SmashyStream Español",
            url: (id) => `https://embed.smashystream.com/playere.php?tmdb=${id}&lang=es`,
            timeout: 15000,
            verified: true,
            language: "es"
        }
    ];

    let currentProviderIndex = 0;
    let frameElement = null;
    let loadTimeout = null;
    let isReloading = false;
    let currentLanguage = "es"; // Idioma por defecto

    function getQueryParam(name) {
        const params = new URLSearchParams(window.location.search);
        return params.get(name);
    }

    function configureIframe() {
        if (!frameElement) return;
        
        // Sin sandbox para evitar errores
        frameElement.removeAttribute('sandbox');
        
        // Atributos necesarios
        frameElement.setAttribute('allowfullscreen', 'true');
        frameElement.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen');
        frameElement.setAttribute('referrerpolicy', 'no-referrer-when-downgrade');
        
        frameElement.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            border: none;
            background: #000;
        `;
    }

    function showLoading(message = "Cargando reproductor en español...") {
        const loading = document.getElementById("playerLoading");
        const errorEl = document.getElementById("playerError");
        const frame = document.getElementById("playerFrame");
        
        if (errorEl) errorEl.classList.add("hidden");
        if (frame) frame.classList.add("hidden");
        if (loading) {
            loading.classList.remove("hidden");
            const loadingText = document.getElementById("loadingText");
            if (loadingText) loadingText.textContent = message;
        }
    }

    function showError(message) {
        const loading = document.getElementById("playerLoading");
        const errorEl = document.getElementById("playerError");
        const frame = document.getElementById("playerFrame");
        
        if (loading) loading.classList.add("hidden");
        if (frame) frame.classList.add("hidden");
        
        if (errorEl) {
            errorEl.innerHTML = `
                <div class="error-container">
                    <p class="error-message">${message}</p>
                    <button id="retryBtn" class="btn primary">Reintentar</button>
                    <button id="switchProviderBtn" class="btn secondary">Cambiar proveedor</button>
                    <button id="switchLanguageBtn" class="btn secondary">Cambiar idioma</button>
                </div>
            `;
            errorEl.classList.remove("hidden");
            
            document.getElementById("retryBtn")?.addEventListener("click", () => {
                const movieId = getQueryParam("id");
                if (movieId) {
                    currentProviderIndex = 0;
                    loadVideo(movieId);
                }
            });
            
            document.getElementById("switchProviderBtn")?.addEventListener("click", () => {
                const movieId = getQueryParam("id");
                if (movieId) {
                    switchToNextProvider(movieId);
                }
            });
            
            document.getElementById("switchLanguageBtn")?.addEventListener("click", () => {
                toggleLanguage();
            });
        }
    }

    function toggleLanguage() {
        if (currentLanguage === "es") {
            currentLanguage = "en";
            console.log("[Reproductor] Cambiando a inglés");
        } else {
            currentLanguage = "es";
            console.log("[Reproductor] Cambiando a español");
        }
        
        const movieId = getQueryParam("id");
        if (movieId) {
            loadVideo(movieId);
        }
    }

    function getProviders() {
        // Usar proveedores configurados en config.js si existen
        if (CONFIG.VIDEO_CONFIG && CONFIG.VIDEO_CONFIG.fallbackProviders) {
            const configured = CONFIG.VIDEO_CONFIG.fallbackProviders
                .filter(p => p.clean === true)
                .map(p => ({
                    name: p.name,
                    url: (id) => {
                        let url = p.url.replace("{movie_id}", id);
                        // Asegurar que incluye el parámetro de idioma
                        if (currentLanguage === "es" && !url.includes("lang=es") && !url.includes("audio_language=es")) {
                            url += url.includes("?") ? "&audio_language=es" : "?audio_language=es";
                        }
                        return url;
                    },
                    timeout: 15000,
                    verified: true
                }));
            
            if (CONFIG.VIDEO_CONFIG.urlTemplate && 
                !CONFIG.VIDEO_CONFIG.urlTemplate.includes("COLOCAR")) {
                configured.unshift({
                    name: CONFIG.VIDEO_CONFIG.provider || "Principal",
                    url: (id) => {
                        let url = CONFIG.VIDEO_CONFIG.urlTemplate.replace("{movie_id}", id);
                        if (currentLanguage === "es" && !url.includes("lang=es") && !url.includes("audio_language=es")) {
                            url += url.includes("?") ? "&audio_language=es" : "?audio_language=es";
                        }
                        return url;
                    },
                    timeout: 15000,
                    verified: true
                });
            }
            
            return configured.length > 0 ? configured : CLEAN_PROVIDERS;
        }
        
        return CLEAN_PROVIDERS;
    }

    function switchToNextProvider(movieId) {
        const providers = getProviders();
        currentProviderIndex++;
        
        if (currentProviderIndex >= providers.length) {
            currentProviderIndex = 0;
        }
        
        const provider = providers[currentProviderIndex];
        console.log(`[Reproductor] Cambiando a: ${provider.name} (${currentLanguage})`);
        
        showLoading(`Cambiando a ${provider.name}...`);
        loadVideoWithProvider(movieId, provider, currentProviderIndex);
    }

    function loadVideoWithProvider(movieId, provider, providerIndex) {
        if (loadTimeout) {
            clearTimeout(loadTimeout);
        }
        
        if (isReloading) {
            console.warn('[Reproductor] Ya hay una carga en progreso');
            return;
        }
        
        isReloading = true;
        
        const videoUrl = provider.url(movieId);
        console.log(`[Reproductor] Cargando desde ${provider.name}: ${videoUrl}`);
        
        // Actualizar título con idioma
        const titleElement = document.getElementById("playerTitle");
        const originalTitle = getQueryParam("title") || "Película";
        if (titleElement) {
            const langBadge = currentLanguage === "es" ? "🇪🇸" : "🇬🇧";
            titleElement.innerHTML = `${originalTitle} <span class="provider-badge">${provider.name} ${langBadge}</span>`;
        }
        
        // Configurar iframe
        configureIframe();
        
        // Crear nuevo iframe
        const container = document.getElementById("playerContainer");
        const oldFrame = document.getElementById("playerFrame");
        const newFrame = document.createElement("iframe");
        
        newFrame.id = "playerFrame";
        newFrame.className = "player-frame hidden";
        newFrame.allowFullscreen = true;
        newFrame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        newFrame.referrerPolicy = "no-referrer-when-downgrade";
        newFrame.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            border: none;
            background: #000;
        `;
        
        if (oldFrame) {
            oldFrame.remove();
        }
        container.appendChild(newFrame);
        frameElement = newFrame;
        
        frameElement.onload = () => {
            console.log(`[Reproductor] ✅ ${provider.name} cargado en ${currentLanguage}`);
            clearTimeout(loadTimeout);
            document.getElementById("playerLoading").classList.add("hidden");
            frameElement.classList.remove("hidden");
            isReloading = false;
        };
        
        frameElement.onerror = () => {
            console.error(`[Reproductor] ❌ Error en ${provider.name}`);
            isReloading = false;
            handleProviderError(movieId, providerIndex);
        };
        
        loadTimeout = setTimeout(() => {
            console.warn(`[Reproductor] ⏱️ Timeout en ${provider.name}`);
            isReloading = false;
            handleProviderError(movieId, providerIndex);
        }, provider.timeout);
        
        frameElement.src = videoUrl;
    }

    function handleProviderError(movieId, failedIndex) {
        if (loadTimeout) {
            clearTimeout(loadTimeout);
        }
        
        const providers = getProviders();
        const nextIndex = failedIndex + 1;
        
        if (nextIndex < providers.length) {
            const nextProvider = providers[nextIndex];
            console.log(`[Reproductor] Intentando siguiente: ${nextProvider.name}`);
            loadVideoWithProvider(movieId, nextProvider, nextIndex);
        } else {
            showError(`No se pudo cargar el video en ${currentLanguage === "es" ? "español" : "inglés"}. Intenta cambiar de proveedor o idioma.`);
        }
    }

    function loadVideo(movieId) {
        const providers = getProviders();
        
        if (providers.length === 0) {
            showError("No hay proveedores de video disponibles.");
            return;
        }
        
        showLoading(`Cargando desde ${providers[0].name} en ${currentLanguage === "es" ? "español" : "inglés"}...`);
        loadVideoWithProvider(movieId, providers[0], 0);
    }

    function init() {
        const movieId = getQueryParam("id");
        const title = getQueryParam("title") || "Película";
        const backdrop = getQueryParam("backdrop") || "";
        
        // Establecer idioma por defecto si viene en la URL
        const langParam = getQueryParam("lang");
        if (langParam === "en") {
            currentLanguage = "en";
        }
        
        document.getElementById("playerTitle").textContent = title;
        document.title = `${title} - ${CONFIG.PLATFORM_NAME}`;
        
        frameElement = document.getElementById("playerFrame");
        
        if (!movieId) {
            showError("No se especificó ID de película.");
            return;
        }
        
        // Configurar fondo
        if (backdrop) {
            const bg = `${CONFIG.IMAGE_BASE_URL}/original${backdrop}`;
            document.querySelector(".player-page").style.backgroundImage = `url('${bg}')`;
            document.querySelector(".player-page").style.backgroundSize = "cover";
            document.querySelector(".player-page").style.backgroundPosition = "center";
        }
        
        setupButtons();
        loadVideo(movieId);
        
        console.log(`[Reproductor] Configurado para ${currentLanguage === "es" ? "español" : "inglés"}`);
        console.log('[Reproductor] Proveedores:', getProviders().map(p => p.name).join(', '));
    }
    
    function setupButtons() {
        document.getElementById("playerFullscreen")?.addEventListener("click", () => {
            if (frameElement.requestFullscreen) {
                frameElement.requestFullscreen().catch(() => {});
            } else if (frameElement.webkitRequestFullscreen) {
                frameElement.webkitRequestFullscreen();
            }
        });
        
        document.getElementById("playerBack")?.addEventListener("click", () => {
            if (document.referrer && document.referrer.includes(window.location.host)) {
                history.back();
            } else {
                window.location.href = "index.html";
            }
        });
        
        // Atajo de teclado para cambiar idioma
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !document.fullscreenElement) {
                history.back();
            }
            if (e.key === "l" || e.key === "L") {
                toggleLanguage();
            }
        });
    }
    
    return { init };
})();

document.addEventListener("DOMContentLoaded", Player.init);