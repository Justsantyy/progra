/**
 * Módulo de renderizado de tarjetas de películas y página de detalles.
 * Incluye soporte para idioma español.
 */
const Movies = (() => {
    let genreMap = {};
    let currentLanguage = "es-ES";

    function setGenreMap(map) {
        genreMap = map;
    }

    function setLanguage(lang) {
        currentLanguage = lang;
    }

    function getQueryParam(name) {
        const params = new URLSearchParams(window.location.search);
        return params.get(name);
    }

    function getYear(dateString) {
        return dateString ? dateString.slice(0, 4) : "—";
    }

    function getGenreNames(genreIds) {
        return (genreIds || [])
            .slice(0, 3)
            .map(id => genreMap[id] || "")
            .filter(Boolean)
            .join(" · ");
    }

    function createSkeletonCard() {
        const div = document.createElement("div");
        div.className = "movie-card skeleton";
        div.innerHTML = `
            <div class="movie-poster skeleton-poster"></div>
            <div class="movie-info">
                <div class="skeleton-line short"></div>
                <div class="skeleton-line medium"></div>
            </div>
        `;
        return div;
    }

    function createMovieCard(movie) {
        const article = document.createElement("article");
        article.className = "movie-card";
        article.dataset.id = movie.id;

        const poster = TMDB.posterUrl(movie.poster_path, "w342");
        const title = movie.title || "Sin título";
        const year = getYear(movie.release_date);
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "—";
        const genreNames = getGenreNames(movie.genre_ids);

        article.innerHTML = `
            <div class="movie-poster">
                <img src="${poster}" 
                     alt="${title}" 
                     loading="lazy" 
                     onerror="this.src='https://via.placeholder.com/342x513?text=Sin+poster'">
                <div class="movie-overlay">
                    <div class="overlay-buttons">
                        <button class="btn-icon play" data-action="play" title="Ver ahora">▶</button>
                        <button class="btn-icon info" data-action="info" title="Más información">ℹ</button>
                        <button class="btn-icon fav" data-action="fav" title="Añadir a favoritos">❤</button>
                    </div>
                    <div class="overlay-info">
                        <h3>${title}</h3>
                        <p>${year} · ⭐ ${rating}</p>
                        <p class="genres">${genreNames}</p>
                    </div>
                </div>
            </div>
            <div class="movie-info">
                <h3>${title}</h3>
                <p>${year} · ⭐ ${rating}</p>
                <p class="genres">${genreNames}</p>
            </div>
        `;

        // Botón reproducir
        article.querySelector('[data-action="play"]').addEventListener("click", (e) => {
            e.stopPropagation();
            const playUrl = createPlayUrl(movie);
            window.location.href = playUrl;
        });

        // Botón información
        article.querySelector('[data-action="info"]').addEventListener("click", (e) => {
            e.stopPropagation();
            window.location.href = `movie.html?id=${movie.id}`;
        });

        // Botón favoritos
        article.querySelector('[data-action="fav"]').addEventListener("click", (e) => {
            e.stopPropagation();
            toggleFavorite(movie);
            updateFavoriteButton(article, movie.id);
        });

        // Click en toda la tarjeta
        article.addEventListener("click", () => {
            window.location.href = `movie.html?id=${movie.id}`;
        });

        return article;
    }

    function createPlayUrl(movie) {
        const params = new URLSearchParams({
            id: movie.id,
            title: movie.title || "Película",
            poster: movie.poster_path || "",
            backdrop: movie.backdrop_path || "",
            lang: "es"
        });
        return `player.html?${params.toString()}`;
    }

    function toggleFavorite(movie) {
        let favorites = JSON.parse(localStorage.getItem("nebula_favorites") || "[]");
        const exists = favorites.some(item => item.id === movie.id);
        
        if (exists) {
            favorites = favorites.filter(item => item.id !== movie.id);
            console.log(`[Movies] Eliminado de favoritos: ${movie.title}`);
        } else {
            favorites.push({
                id: movie.id,
                title: movie.title,
                poster: movie.poster_path,
                backdrop: movie.backdrop_path,
                added_at: new Date().toISOString()
            });
            console.log(`[Movies] Añadido a favoritos: ${movie.title}`);
        }
        
        localStorage.setItem("nebula_favorites", JSON.stringify(favorites));
    }

    function updateFavoriteButton(card, movieId) {
        const favBtn = card.querySelector('[data-action="fav"]');
        if (!favBtn) return;
        
        const favorites = JSON.parse(localStorage.getItem("nebula_favorites") || "[]");
        const isFav = favorites.some(item => item.id === movieId);
        
        favBtn.textContent = isFav ? "❤️" : "❤";
        favBtn.style.color = isFav ? "#ff6b6b" : "white";
    }

    function showSkeletons(container, count = 6) {
        container.innerHTML = "";
        const row = document.createElement("div");
        row.className = "movies-row";
        for (let i = 0; i < count; i++) {
            row.appendChild(createSkeletonCard());
        }
        container.appendChild(row);
    }

    function renderHorizontalSection(container, movies) {
        container.innerHTML = "";
        
        if (!movies || movies.length === 0) {
            container.innerHTML = `<div class="empty-state">No hay películas disponibles.</div>`;
            return;
        }
        
        const row = document.createElement("div");
        row.className = "movies-row";
        movies.forEach(movie => {
            const card = createMovieCard(movie);
            updateFavoriteButton(card, movie.id);
            row.appendChild(card);
        });
        container.appendChild(row);
    }

    function showSectionError(container, message = "No se pudieron cargar las películas.") {
        container.innerHTML = `<div class="error-state">${message}</div>`;
    }

    async function initMovieDetailsPage() {
        const container = document.getElementById("movieDetail");
        if (!container) return;

        const movieId = getQueryParam("id");
        if (!movieId) {
            container.innerHTML = `<div class="error-state">ID de película no válido.</div>`;
            return;
        }

        container.innerHTML = `
            <div class="detail-loading">
                <div class="spinner"></div>
                <p>Cargando detalles de la película...</p>
            </div>
        `;

        try {
            const movie = await TMDB.getMovieDetails(movieId);
            renderMovieDetails(container, movie);
        } catch (error) {
            console.error('[Movies] Error al cargar detalles:', error);
            container.innerHTML = `
                <div class="error-state">
                    Error al cargar los detalles: ${error.message}
                </div>
            `;
        }
    }

    function renderMovieDetails(container, movie) {
        const credits = movie.credits || {};
        const backdrop = TMDB.backdropUrl(movie.backdrop_path);
        const poster = TMDB.posterUrl(movie.poster_path, "w500");
        const title = movie.title || "Sin título";
        const year = getYear(movie.release_date);
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "—";
        const runtime = movie.runtime
            ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}min`
            : "—";
        const genres = (movie.genres || []).map(g => g.name).join(" · ");
        const overview = movie.overview || "Sin sinopsis disponible.";
        const director = (credits.crew || []).find(m => m.job === "Director")?.name || "No disponible";
        const cast = (credits.cast || []).slice(0, 8).map(actor => actor.name).join(", ") || "No disponible";
        const tagline = movie.tagline ? `"${movie.tagline}"` : "";
        const voteCount = movie.vote_count ? `(${movie.vote_count} votos)` : "";
        const originalLanguage = movie.original_language === "es" ? "Español" : 
                                movie.original_language === "en" ? "Inglés" : 
                                movie.original_language?.toUpperCase() || "—";
        const productionCompanies = (movie.production_companies || [])
            .slice(0, 3)
            .map(company => company.name)
            .join(", ") || "No disponible";

        container.innerHTML = `
            <div class="detail-backdrop" style="background-image: url('${backdrop}')"></div>
            <div class="detail-content">
                <img src="${poster}" 
                     alt="${title}" 
                     class="detail-poster" 
                     onerror="this.src='https://via.placeholder.com/500x750?text=Sin+poster'">
                <div class="detail-info">
                    <h1>${title}</h1>
                    ${tagline ? `<p class="detail-tagline">${tagline}</p>` : ""}
                    
                    <div class="detail-meta">
                        <span class="badge">${year}</span>
                        <span class="badge">${runtime}</span>
                        <span class="badge">⭐ ${rating} ${voteCount}</span>
                        <span class="badge">${originalLanguage}</span>
                    </div>
                    
                    <p class="detail-genres"><strong>Géneros:</strong> ${genres}</p>
                    
                    <p class="detail-overview">${overview}</p>
                    
                    <div class="detail-info-grid">
                        <p><strong>Director:</strong> ${director}</p>
                        <p><strong>Reparto:</strong> ${cast}</p>
                        ${productionCompanies !== "No disponible" ? 
                            `<p><strong>Productoras:</strong> ${productionCompanies}</p>` : ""}
                    </div>
                    
                    <div class="detail-actions">
                        <button id="btnPlay" class="btn primary">
                            ▶ Reproducir en español
                        </button>
                        <button id="btnList" class="btn secondary">
                            + Mi lista
                        </button>
                        <button id="btnShare" class="btn secondary">
                            🔗 Compartir
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Configurar botones
        setupDetailButtons(movie, title);
    }

    function setupDetailButtons(movie, title) {
        // Botón reproducir
        document.getElementById("btnPlay")?.addEventListener("click", () => {
            const playUrl = createPlayUrl({
                id: movie.id,
                title: title,
                poster_path: movie.poster_path,
                backdrop_path: movie.backdrop_path
            });
            window.location.href = playUrl;
        });

        // Botón mi lista
        const listBtn = document.getElementById("btnList");
        if (listBtn) {
            let savedList = JSON.parse(localStorage.getItem("nebula_list") || "[]");
            const isSaved = savedList.some(item => item.id === movie.id);
            listBtn.textContent = isSaved ? "✓ En mi lista" : "+ Mi lista";

            listBtn.addEventListener("click", () => {
                let saved = JSON.parse(localStorage.getItem("nebula_list") || "[]");
                const exists = saved.some(item => item.id === movie.id);
                
                if (exists) {
                    saved = saved.filter(item => item.id !== movie.id);
                    listBtn.textContent = "+ Mi lista";
                    console.log(`[Movies] Eliminado de mi lista: ${title}`);
                } else {
                    saved.push({ 
                        id: movie.id, 
                        title: title, 
                        poster: movie.poster_path, 
                        backdrop: movie.backdrop_path,
                        added_at: new Date().toISOString()
                    });
                    listBtn.textContent = "✓ En mi lista";
                    console.log(`[Movies] Añadido a mi lista: ${title}`);
                }
                
                localStorage.setItem("nebula_list", JSON.stringify(saved));
            });
        }

        // Botón compartir
        document.getElementById("btnShare")?.addEventListener("click", () => {
            const url = window.location.href;
            
            if (navigator.share) {
                navigator.share({
                    title: title,
                    text: `Mira ${title} en ${CONFIG.PLATFORM_NAME}`,
                    url: url
                }).catch(() => {});
            } else if (navigator.clipboard) {
                navigator.clipboard.writeText(url).then(() => {
                    alert("Enlace copiado al portapapeles");
                }).catch(() => {
                    prompt("Copia este enlace:", url);
                });
            } else {
                prompt("Copia este enlace:", url);
            }
        });
    }

    return {
        setGenreMap,
        setLanguage,
        createMovieCard,
        createSkeletonCard,
        showSkeletons,
        renderHorizontalSection,
        showSectionError,
        initMovieDetailsPage,
        getQueryParam,
        createPlayUrl,
        toggleFavorite
    };
})();

// Auto-inicializar si estamos en movie.html
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("movieDetail")) {
        Movies.initMovieDetailsPage();
    }
});