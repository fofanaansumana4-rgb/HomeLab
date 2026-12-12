# HomeLab

## admin-panel/
Адмін-панель для моніторингу сервера на базі [Tabler](https://github.com/tabler/tabler) (MIT): CPU, RAM, диск, Docker-контейнери.

```bash
cd admin-panel
python3 server.py            # http://127.0.0.1:8080
HOST=0.0.0.0 PORT=8080 python3 server.py
```

Лише стандартна бібліотека Python, без збірки. Панель не має автентифікації: не відкривайте її в інтернет без reverse-proxy з паролем.

## tabler-source/
Повний клон вихідного коду Tabler (без `.git`, `docs` та `screenshots`) для кастомізації та збірки (`pnpm install && pnpm build`). Ліцензія MIT: `tabler-source/LICENSE`.
