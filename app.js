/**
 * Módulo principal de la página de inicio.
 * Gestiona el hero, secciones de películas y navegación.
 */
const App = (() => {
    const GENRE_MAP = {};
    let heroTimer = null;
    let trendingMovies = [];

    async function init() {
        setupBackToTop();
        Search.init();
        await loadGenres();
        await loadHero();
        await loadSections();
        setupHeroRotation();
        setupNavLinks();
    }

    function setupNavLinks() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener("click", function (e) {
                const target = document.querySelector(this.getAttribute("href"));
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth" });
                }
            });
        });
    }

    async function loadGenres() {
        try {
            const genres = await TMDB.getGenres();
            genres.forEach(g => { GENRE_MAP[g.id] = g.name; });
            Movies.setGenreMap(GENRE_MAP);
            window.GENRE_MAP = GENRE_MAP;
            console.log('[App] Géneros cargados:', genres.length);
        } catch (error) {
            console.warn("[App] No se pudieron cargar los géneros", error);
        }
    }

    async function loadHero() {
        const heroContainer = document.getElementById("hero");
        if (!heroContainer) return;

        try {
            trendingMovies = await TMDB.getTrendingMovies();
            if (!trendingMovies.length) {
                heroContainer.innerHTML = `<div class="hero-empty">No hay películas destacadas.</div>`;
                return;
            }
            renderHero(trendingMovies[0]);
        } catch (error) {
            console.error('[App] Error al cargar hero:', error);
            heroContainer.innerHTML = `<div class="hero-empty">Error al cargar película destacada.</div>`;
        }
    }

    function renderHero(movie) {
        const heroContainer = document.getElementById("hero");
        if (!heroContainer) return;

        const backdrop = TMDB.backdropUrl(movie.backdrop_path);
        const title = movie.title || "Sin título";
        const year = movie.release_date ? movie.release_date.slice(0, 4) : "—";
        const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "—";
        const genres = (movie.genre_ids || [])
            .slice(0, 3)
            .map(id => GENRE_MAP[id] || "")
            .filter(Boolean)
            .join(" · ");
        const overview = movie.overview || "Sin sinopsis disponible.";

        heroContainer.innerHTML = `
            <div class="hero-backdrop" style="background-image: url('${backdrop}')"></div>
            <div class="hero-overlay"></div>
            <div class="hero-content">
                <h1 class="hero-title">${title}</h1>
                <div class="hero-meta">
                    <span>${year}</span>
                    <span>⭐ ${rating}</span>
                    <span>${genres}</span>
                </div>
                <p class="hero-description">${overview}</p>
                <div class="hero-actions">
                    <button class="btn primary hero-play" 
                            data-id="${movie.id}" 
                            data-title="${encodeURIComponent(title)}" 
                            data-poster="${encodeURIComponent(movie.poster_path || "")}" 
                            data-backdrop="${encodeURIComponent(movie.backdrop_path || "")}">
                        ▶ Ver ahora
                    </button>
                    <button class="btn secondary hero-info" data-id="${movie.id}">
                        ℹ Más información
                    </button>
                </div>
            </div>
        `;

        heroContainer.querySelector(".hero-play").addEventListener("click", function () {
            const id = this.dataset.id;
            const title = this.dataset.title;
            const poster = this.dataset.poster;
            const backdrop = this.dataset.backdrop;
            window.location.href = `player.html?id=${id}&title=${title}&poster=${poster}&backdrop=${backdrop}&lang=es`;
        });

        heroContainer.querySelector(".hero-info").addEventListener("click", function () {
            window.location.href = `movie.html?id=${this.dataset.id}`;
        });
    }

    function setupHeroRotation() {
        if (!trendingMovies.length) return;
        let index = 0;
        clearInterval(heroTimer);
        heroTimer = setInterval(() => {
            index = (index + 1) % trendingMovies.length;
            renderHero(trendingMovies[index]);
        }, 8000);
    }

    async function loadSections() {
        const sectionsContainer = document.getElementById("sections");
        if (!sectionsContainer) return;

        sectionsContainer.innerHTML = "";

        const sections = [
            { 
                title: "🔥 Tendencias", 
                load: () => TMDB.getTrendingMovies() 
            },
            { 
                title: "⭐ Películas populares", 
                load: () => TMDB.getPopularMovies() 
            },
            { 
                title: "🏆 Mejor valoradas", 
                load: () => TMDB.getTopRatedMovies() 
            },
            { 
                title: "📅 Estrenos", 
                load: () => TMDB.getUpcomingMovies() 
            },
            { 
                title: "💥 Acción", 
                load: () => TMDB.getMoviesByGenre(28) 
            },
            { 
                title: "🚀 Ciencia ficción", 
                load: () => TMDB.getMoviesByGenre(878) 
            },
            { 
                title: "🎬 Animación", 
                load: () => TMDB.getMoviesByGenre(16) 
            },
            { 
                title: "👻 Terror", 
                load: () => TMDB.getMoviesByGenre(27) 
            },
            { 
                title: "😄 Comedia", 
                load: () => TMDB.getMoviesByGenre(35) 
            },
            { 
                title: "🎭 Drama", 
                load: () => TMDB.getMoviesByGenre(18) 
            },
            { 
                title: "🎵 Musical", 
                load: () => TMDB.getMoviesByGenre(10402) 
            },
            { 
                title: "💕 Romance", 
                load: () => TMDB.getMoviesByGenre(10749) 
            }
        ];

        for (const section of sections) {
            const sectionEl = createSectionElement(section.title);
            sectionsContainer.appendChild(sectionEl);
            const rowContainer = sectionEl.querySelector(".section-row");

            try {
                Movies.showSkeletons(rowContainer, 6);
                const movies = await section.load();
                Movies.renderHorizontalSection(rowContainer, movies);
            } catch (error) {
                console.error(`[App] Error cargando sección "${section.title}":`, error);
                Movies.showSectionError(rowContainer, "No se pudieron cargar estas películas.");
            }
        }
    }

    function createSectionElement(title) {
        const section = document.createElement("section");
        section.className = "section";
        section.innerHTML = `
            <div class="section-header">
                <h2>${title}</h2>
                <button class="btn secondary btn-scroll-left" aria-label="Desplazar izquierda">←</button>
                <button class="btn secondary btn-scroll-right" aria-label="Desplazar derecha">→</button>
            </div>
            <div class="section-row movies-row"></div>
        `;
        
        // Agregar funcionalidad de scroll horizontal
        const row = section.querySelector(".section-row");
        const btnLeft = section.querySelector(".btn-scroll-left");
        const btnRight = section.querySelector(".btn-scroll-right");
        
        btnLeft.addEventListener("click", () => {
            row.scrollBy({ left: -600, behavior: "smooth" });
        });
        
        btnRight.addEventListener("click", () => {
            row.scrollBy({ left: 600, behavior: "smooth" });
        });
        
        return section;
    }

    function setupBackToTop() {
        const btn = document.getElementById("backToTop");
        if (!btn) return;

        window.addEventListener("scroll", () => {
            if (window.scrollY > 300) {
                btn.classList.add("visible");
            } else {
                btn.classList.remove("visible");
            }
        });

        btn.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    return { init };
})();

document.addEventListener("DOMContentLoaded", App.init);