from flask import Blueprint, jsonify
from database import get_db_connection

bp = Blueprint("history", __name__, url_prefix="/api")


@bp.route("/history", methods=["GET"])
def get_history():
    conn = get_db_connection()
    rows = conn.execute(
        """
        SELECT id, number, confidence, created_at
        FROM recognition_records
        ORDER BY created_at DESC
        """
    ).fetchall()
    conn.close()

    records = [
        {
            "id": row["id"],
            "number": row["number"],
            "confidence": row["confidence"],
            "created_at": row["created_at"],
        }
        for row in rows
    ]

    return jsonify(
        {
            "success": True,
            "data": records,
            "message": "History retrieved successfully",
        }
    )


@bp.route("/history/<int:record_id>", methods=["DELETE"])
def delete_record(record_id):
    conn = get_db_connection()
    cursor = conn.execute(
        "DELETE FROM recognition_records WHERE id = ?", (record_id,)
    )
    conn.commit()
    deleted = cursor.rowcount
    conn.close()

    if deleted == 0:
        return jsonify(
            {"success": False, "data": None, "message": "Record not found"}
        ), 404

    return jsonify(
        {"success": True, "data": None, "message": "Record deleted successfully"}
    )


@bp.route("/history/clear", methods=["POST"])
def clear_history():
    conn = get_db_connection()
    conn.execute("DELETE FROM recognition_records")
    conn.commit()
    conn.close()

    return jsonify(
        {
            "success": True,
            "data": None,
            "message": "All history cleared successfully",
        }
    )
