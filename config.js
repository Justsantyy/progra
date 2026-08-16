/**
 * CONFIGURACIÓN GLOBAL DE NEBULA
 */
const CONFIG = {
    PLATFORM_NAME: "NEBULA",

    // Token de TMDB
    TMDB_TOKEN: "2bbb3ef9723daca332ac6c685a80f47b",
    TMDB_AUTH_TYPE: "api_key",

    TMDB_BASE_URL: "https://api.themoviedb.org/3",
    IMAGE_BASE_URL: "https://image.tmdb.org/t/p",

    VIDEO_CONFIG: {
        provider: "multiembed",
        baseUrl: "https://multiembed.mov",
        urlTemplate: "https://multiembed.mov/?video_id={movie_id}&tmdb=1&audio_language=es",
        
        fallbackProviders: [
            {
                name: "MultiEmbed ES",
                url: "https://multiembed.mov/?video_id={movie_id}&tmdb=1&audio_language=es",
                clean: true
            },
            {
                name: "Embed.su ES",
                url: "https://embed.su/embed/movie/{movie_id}?lang=es",
                clean: true
            },
            {
                name: "VidLink Pro ES",
                url: "https://vidlink.pro/movie/{movie_id}?lang=es",
                clean: true
            }
        ]
    }
};