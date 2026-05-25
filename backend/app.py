from flask import Flask
from flask_cors import CORS
from config import PORT
from database import init_db
from routes import recognition_bp, history_bp


def create_app():
    app = Flask(__name__, static_folder="../frontend", static_url_path="")
    CORS(app)

    init_db()

    app.register_blueprint(recognition_bp)
    app.register_blueprint(history_bp)

    @app.route("/")
    def index():
        return app.send_static_file("index.html")

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=PORT, debug=True)
