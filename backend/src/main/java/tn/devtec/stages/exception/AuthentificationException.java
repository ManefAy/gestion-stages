package tn.devtec.stages.exception;

// Wrong login/password, or disabled account → HTTP 401 Unauthorized
public class AuthentificationException extends RuntimeException {

    public AuthentificationException(String message) {
        super(message);
    }
}