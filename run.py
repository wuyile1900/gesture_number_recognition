import os
import sys

# Add backend to path
backend_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "backend")
sys.path.insert(0, backend_dir)

from backend.app import create_app
from backend.config import PORT


def main():
    app = create_app()
    print(f"=" * 50)
    print(f"手势数字识别系统已启动")
    print(f"访问地址: http://localhost:{PORT}")
    print(f"=" * 50)
    app.run(host="0.0.0.0", port=PORT, debug=False)


if __name__ == "__main__":
    main()
