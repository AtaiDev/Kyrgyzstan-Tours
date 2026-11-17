<div align="center">

<img src="docs/images/readme/banner.svg" alt="Kyrgyzstan Tours — горы, озёра и кочевые традиции" width="100%">

<br>
<br>

<p align="center"><a href="https://kyrgyzstan-tours.onrender.com"><img src="docs/images/readme/button-site.svg" alt="Открыть сайт" height="54"></a>&nbsp;&nbsp;<a href="https://kyrgyzstan-tours.onrender.com/admin"><img src="docs/images/readme/button-admin.svg" alt="Админ-панель" height="54"></a></p>

<img src="docs/images/readme/chips.svg" alt="Django 5.2 · React 19 · three.js · TypeScript · Tailwind 4 · RU · EN · KG" height="36">

</div>

<br>

<picture>
  <source srcset="docs/images/readme/flight.avif" type="image/avif">
  <img src="docs/images/readme/flight.webp" alt="3D-полёт: Джети-Огуз, переход сквозь облака и озеро Сары-Челек" width="100%">
</picture>

<p align="center"><sub>Реальный рельеф Copernicus DEM и снимки Sentinel-2 · камера летит за прокруткой: Джети-Огуз → облака → Сары-Челек</sub></p>

<br>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/heading-features-dark.svg"><img src="docs/images/readme/heading-features-light.svg" alt="Главное" height="48"></picture>

<p align="center">
<img src="docs/images/readme/feature-1.svg" width="32%" alt="Реальный 3D-полёт">
<img src="docs/images/readme/feature-2.svg" width="32%" alt="Карта Кыргызстана">
<img src="docs/images/readme/feature-3.svg" width="32%" alt="Видео на первом экране">
</p>
<p align="center">
<img src="docs/images/readme/feature-4.svg" width="32%" alt="Экскурсии и заявки">
<img src="docs/images/readme/feature-5.svg" width="32%" alt="Своя админ-панель">
<img src="docs/images/readme/feature-6.svg" width="32%" alt="Три языка">
</p>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/heading-gallery-dark.svg"><img src="docs/images/readme/heading-gallery-light.svg" alt="Как это выглядит" height="48"></picture>

<p align="center">
<img src="docs/images/readme/card-desktop-hero.svg" width="49%" alt="Первый экран">
<img src="docs/images/readme/card-desktop-journey.svg" width="49%" alt="3D-полёт">
</p>
<p align="center">
<img src="docs/images/readme/card-desktop-destinations.svg" width="49%" alt="Направления">
<img src="docs/images/readme/card-desktop-regions.svg" width="49%" alt="Карта">
</p>
<p align="center">
<img src="docs/images/readme/card-desktop-tours.svg" width="49%" alt="Экскурсии">
<img src="docs/images/readme/card-desktop-culture.svg" width="49%" alt="Культура">
</p>
<p align="center">
<img src="docs/images/readme/card-desktop-contact.svg" width="49%" alt="Окно «Связаться»">
<img src="docs/images/readme/card-desktop-admin.svg" width="49%" alt="Админ-панель">
</p>
<p align="center">
<img src="docs/images/readme/card-mobile-hero.svg" width="19%" alt="Главная на телефоне">
<img src="docs/images/readme/card-mobile-journey.svg" width="19%" alt="3D-полёт на телефоне">
<img src="docs/images/readme/card-mobile-destinations.svg" width="19%" alt="Направления на телефоне">
<img src="docs/images/readme/card-mobile-tours.svg" width="19%" alt="Экскурсии на телефоне">
<img src="docs/images/readme/card-mobile-contact.svg" width="19%" alt="Заявка на телефоне">
</p>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/heading-stack-dark.svg"><img src="docs/images/readme/heading-stack-light.svg" alt="Технологии" height="48"></picture>

<img src="docs/images/readme/tech.svg" alt="Django 5.2, Python 3.13, React 19, TypeScript, Tailwind CSS 4, three.js, Vite, PostgreSQL, Docker, Cloudflare R2" width="100%">

<br>

<img src="docs/images/readme/architecture.svg" alt="Сайт, 3D-полёт и админ-панель работают через Django REST API; данные — в PostgreSQL (Neon), файлы — в Cloudflare R2" width="100%">

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/heading-start-dark.svg"><img src="docs/images/readme/heading-start-light.svg" alt="Быстрый старт" height="48"></picture>

**① Бэкенд**

```bash
cd backend
python -m venv .venv
source .venv/Scripts/activate      # macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py setup_roles
python manage.py createsuperuser
python manage.py seed_demo
python manage.py runserver
```

**② Фронтенд** — во втором терминале

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

**Готово:** сайт — http://localhost:5173 · админ-панель — http://localhost:5173/admin

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/heading-deploy-dark.svg"><img src="docs/images/readme/heading-deploy-light.svg" alt="Публикация" height="48"></picture>

<img src="docs/images/readme/deploy.svg" alt="Render запускает сайт, Neon хранит базу, Cloudflare R2 хранит фото и видео" width="100%">

<p align="center">
  <a href="https://render.com/deploy?repo=https://github.com/AtaiDev/Kyrgyzstan-Tours"><img src="https://render.com/images/deploy-to-render-button.svg" alt="Deploy to Render" height="38"></a>
  <br>
  <sub>Пошаговая настройка Neon и R2 — в <a href="docs/GUIDE.md#публикация-в-интернете">руководстве</a></sub>
</p>

## <picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/readme/heading-docs-dark.svg"><img src="docs/images/readme/heading-docs-light.svg" alt="Документация" height="48"></picture>

<p align="center">
<a href="docs/GUIDE.md#переменные-окружения"><img src="docs/images/readme/doc-1.svg" width="24%" alt="Настройки"></a>
<a href="docs/GUIDE.md#админ-панель-роли-и-первый-администратор"><img src="docs/images/readme/doc-2.svg" width="24%" alt="Админка и роли"></a>
<a href="docs/GUIDE.md#3d-полёт-над-горами"><img src="docs/images/readme/doc-3.svg" width="24%" alt="3D-полёт"></a>
<a href="docs/GUIDE.md#многоязычность"><img src="docs/images/readme/doc-4.svg" width="24%" alt="Три языка"></a>
</p>
<p align="center">
<a href="docs/GUIDE.md#тесты-и-проверки-качества"><img src="docs/images/readme/doc-5.svg" width="24%" alt="Тесты"></a>
<a href="docs/GUIDE.md#безопасность"><img src="docs/images/readme/doc-6.svg" width="24%" alt="Безопасность"></a>
<a href="docs/GUIDE.md#лицензии-и-источники-материалов"><img src="docs/images/readme/doc-7.svg" width="24%" alt="Лицензии"></a>
<a href="docs/GUIDE.md#частые-проблемы"><img src="docs/images/readme/doc-8.svg" width="24%" alt="Частые вопросы"></a>
</p>

> [!NOTE]
> Проект идёт с **демонстрационным контентом**: часть гидов, отзывов и цифр вымышлена и помечена «Пример». Фото и видео используются по открытым лицензиям — авторы перечислены на странице сайта [«Авторы фото»](https://kyrgyzstan-tours.onrender.com/ru/credits).

<br>

<img src="docs/images/readme/footer.svg" alt="Kyrgyzstan Tours" width="100%">

<p align="center">
  <sub>
    <a href="https://kyrgyzstan-tours.onrender.com">Сайт</a> &nbsp;·&nbsp;
    <a href="https://kyrgyzstan-tours.onrender.com/admin">Админ-панель</a> &nbsp;·&nbsp;
    <a href="docs/GUIDE.md">Руководство</a> &nbsp;·&nbsp;
    <a href="https://kyrgyzstan-tours.onrender.com/ru/credits">Авторы фото</a>
  </sub>
</p>
