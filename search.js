/**
 * Módulo de búsqueda con debounce.
 */
const Search = (() => {
    let modal, input, results, closeBtn, searchBtn;
    let debounceTimer;

    function init() {
        searchBtn = document.getElementById("searchBtn");
        modal = document.getElementById("searchModal");
        input = document.getElementById("searchInput");
        results = document.getElementById("searchResults");
        closeBtn = document.getElementById("closeSearch");

        if (!searchBtn || !modal) return;

        searchBtn.addEventListener("click", open);
        closeBtn.addEventListener("click", close);
        modal.addEventListener("click", (e) => {
            if (e.target === modal) close();
        });
        input.addEventListener("input", handleInput);
        
        // Cerrar con tecla Escape
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && modal.classList.contains("active")) {
                close();
            }
        });
    }

    function open() {
        modal.classList.add("active");
        input.value = "";
        results.innerHTML = `<div class="search-hint">Escribe para buscar películas...</div>`;
        setTimeout(() => input.focus(), 100);
    }

    function close() {
        modal.classList.remove("active");
    }

    function handleInput() {
        clearTimeout(debounceTimer);
        const query = input.value.trim();

        if (!query) {
            results.innerHTML = `<div class="search-hint">Escribe para buscar películas...</div>`;
            return;
        }

        results.innerHTML = `<div class="spinner"></div>`;

        debounceTimer = setTimeout(async () => {
            try {
                const movies = await TMDB.searchMovies(query);
                if (!movies.length) {
                    results.innerHTML = `<div class="empty-state">No se encontraron resultados para "${query}".</div>`;
                    return;
                }
                renderResults(movies);
            } catch (error) {
                console.error('[Search] Error:', error);
                results.innerHTML = `<div class="error-state">Error al buscar: ${error.message}</div>`;
            }
        }, 500);
    }

    function renderResults(movies) {
        const container = document.createElement("div");
        container.className = "search-results-grid";
        movies.forEach(movie => {
            container.appendChild(Movies.createMovieCard(movie));
        });
        results.innerHTML = "";
        results.appendChild(container);
    }

    return { init, open, close };
})();