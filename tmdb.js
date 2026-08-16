/**
 * TMDB - Módulo para obtener información de películas en español
 */
const TMDB = (() => {
    const cache = new Map();
    const CACHE_TTL = 10 * 60 * 1000; // 10 minutos

    function getHeaders() {
        const headers = { "Content-Type": "application/json" };
        if (CONFIG.TMDB_AUTH_TYPE === "bearer") {
            headers.Authorization = `Bearer ${CONFIG.TMDB_TOKEN}`;
        }
        return headers;
    }

    function buildUrl(endpoint, params = {}) {
        const url = new URL(`${CONFIG.TMDB_BASE_URL}${endpoint}`);
        // Forzar español de España y Latinoamérica
        const defaultParams = { 
            language: "es-ES",
            include_adult: false,
            "watch_region": "ES"
        };
        const merged = { ...defaultParams, ...params };
        for (const [key, value] of Object.entries(merged)) {
            if (value !== undefined && value !== null && value !== "") {
                url.searchParams.set(key, value);
            }
        }
        if (CONFIG.TMDB_AUTH_TYPE === "api_key") {
            url.searchParams.set("api_key", CONFIG.TMDB_TOKEN);
        }
        return url;
    }

    async function fetchFromTMDB(endpoint, params = {}) {
        const url = buildUrl(endpoint, params);
        const cacheKey = url.toString();
        const cached = cache.get(cacheKey);

        if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
            return cached.data;
        }

        try {
            const response = await fetch(url, { headers: getHeaders() });
            if (!response.ok) {
                throw new Error(`Error TMDB: ${response.status} ${response.statusText}`);
            }
            const data = await response.json();
            cache.set(cacheKey, { data, timestamp: Date.now() });
            return data;
        } catch (error) {
            console.error(`[TMDB] ${error.message}`);
            throw error;
        }
    }

    function posterUrl(path, size = "w500") {
        if (!path) return "https://via.placeholder.com/500x750?text=Sin+poster";
        return `${CONFIG.IMAGE_BASE_URL}/${size}${path}`;
    }

    function backdropUrl(path, size = "original") {
        if (!path) return "";
        return `${CONFIG.IMAGE_BASE_URL}/${size}${path}`;
    }

    async function getTrendingMovies() {
        const data = await fetchFromTMDB("/trending/movie/week");
        return data.results || [];
    }

    async function getPopularMovies() {
        const data = await fetchFromTMDB("/movie/popular", {
            language: "es-ES",
            region: "ES"
        });
        return data.results || [];
    }

    async function getTopRatedMovies() {
        const data = await fetchFromTMDB("/movie/top_rated", {
            language: "es-ES"
        });
        return data.results || [];
    }

    async function getUpcomingMovies() {
        const data = await fetchFromTMDB("/movie/upcoming", {
            language: "es-ES",
            region: "ES"
        });
        return data.results || [];
    }

    async function getMoviesByGenre(genreId) {
        const data = await fetchFromTMDB("/discover/movie", {
            with_genres: genreId,
            sort_by: "popularity.desc",
            language: "es-ES",
            "with_original_language": "es|en", // Priorizar español e inglés
            "watch_region": "ES"
        });
        return data.results || [];
    }

    async function getMovieDetails(movieId) {
        return fetchFromTMDB(`/movie/${movieId}`, { 
            append_to_response: "credits,videos,translations",
            language: "es-ES"
        });
    }

    async function getMovieCredits(movieId) {
        const data = await fetchFromTMDB(`/movie/${movieId}/credits`, {
            language: "es-ES"
        });
        return data;
    }

    async function searchMovies(query) {
        const data = await fetchFromTMDB("/search/movie", {
            query: query,
            include_adult: false,
            language: "es-ES",
            region: "ES"
        });
        return data.results || [];
    }

    async function getGenres() {
        const data = await fetchFromTMDB("/genre/movie/list", {
            language: "es-ES"
        });
        return data.genres || [];
    }

    // Obtener disponibilidad en español
    async function getSpanishAvailability(movieId) {
        try {
            const data = await fetchFromTMDB(`/movie/${movieId}/translations`);
            const translations = data.translations || [];
            const spanish = translations.find(t => 
                t.iso_639_1 === 'es' || 
                t.iso_639_1 === 'es-ES' || 
                t.english_name?.toLowerCase().includes('spanish')
            );
            return spanish ? true : false;
        } catch {
            return false;
        }
    }

    return {
        fetchFromTMDB,
        posterUrl,
        backdropUrl,
        getTrendingMovies,
        getPopularMovies,
        getTopRatedMovies,
        getUpcomingMovies,
        getMoviesByGenre,
        getMovieDetails,
        getMovieCredits,
        searchMovies,
        getGenres,
        getSpanishAvailability
    };
})();