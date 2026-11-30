package tn.devtec.stages.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// CORS: allow the React app (another origin: port 5173) to call our API (port 8080)
@Configuration   // a class that configures Spring
public class CorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")                           // every URL of our API
                .allowedOrigins("http://localhost:5173")         // ONLY our React app (not "*")
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS") // OPTIONS = preflight
                .allowedHeaders("*");                            // e.g. Content-Type (and Authorization in Step 7)
    }
}