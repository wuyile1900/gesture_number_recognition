from flask import Blueprint, request, jsonify
from database import get_db_connection

bp = Blueprint("recognition", __name__, url_prefix="/api")


@bp.route("/recognition", methods=["POST"])
def save_recognition():
    data = request.get_json() or {}
    number = data.get("number")
    confidence = data.get("confidence", 0.0)

    if number is None or not isinstance(number, int):
        return jsonify(
            {
                "success": False,
                "data": None,
                "message": "number is required and must be an integer",
            }
        ), 400

    conn = get_db_connection()
    cursor = conn.execute(
        "INSERT INTO recognition_records (number, confidence) VALUES (?, ?)",
        (number, confidence),
    )
    record_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return jsonify(
        {
            "success": True,
            "data": {"id": record_id},
            "message": "Recognition saved successfully",
        }
    )
