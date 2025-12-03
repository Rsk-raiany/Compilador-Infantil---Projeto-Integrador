from flask import Flask, request, render_template, send_from_directory, jsonify
import subprocess, tempfile, os, sys, shlex
import uuid
import pathlib

app = Flask(__name__, static_folder="static", template_folder="templates")

# Rota principal
@app.route("/")
def index():
    return render_template("index.html")

# Rota para executar código Python enviado pelo frontend
@app.route("/run", methods=["POST"])
def run_code():
    code = request.form.get("code", "")
    # cria arquivo temporário
    tmp_dir = pathlib.Path("tmp_runs")
    tmp_dir.mkdir(exist_ok=True)
    file_id = uuid.uuid4().hex
    tmp_path = tmp_dir / f"code_{file_id}.py"

    tmp_path.write_text(code, encoding="utf-8")

    # comando para executar Python (usa o mesmo interpretador)
    python_exec = sys.executable or "python"

    try:
        # use subprocess.run com timeout para evitar travamentos
        proc = subprocess.run(
            [python_exec, str(tmp_path)],
            capture_output=True,
            text=True,
            timeout=5  # segundos
        )
        output = proc.stdout + proc.stderr
    except subprocess.TimeoutExpired:
        output = "⚠️ Tempo de execução excedido (5s). Tente simplificar o código."
    except Exception as e:
        output = f"Erro ao executar o código: {e}"
    finally:
        # opcional: remover arquivo temporário
        try:
            tmp_path.unlink()
        except Exception:
            pass

    # Limitar tamanho da resposta (proteção simples)
    if len(output) > 20000:
        output = output[:20000] + "\n\n[Saída muito longa — truncada]"

    return output

# rota para servir arquivos estáticos adicionais (opcional)
@app.route("/static/<path:filename>")
def custom_static(filename):
    return send_from_directory("static", filename)

if __name__ == "__main__":
    app.run(debug=True)
