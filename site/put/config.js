// Настройки, которые можно менять без программиста.
window.PKS_CONFIG = {
  // Ссылка на страницу клуба «Поколение созидателей». Пока пусто — показывается «скоро откроется».
  clubUrl: location.origin + (window.PKS_SITE || '/') + 'club/',
  // Видеообращение основателя: ссылка на mp4-файл (например /video/welcome.mp4). Пусто — блок скрыт.
  welcomeVideo: '',
  // Сервер (Google Apps Script). Адрес развёртывания веб-приложения.
  apiUrl: 'https://script.google.com/macros/s/AKfycbwcV_AhFkFySZrZl86-KCwi_MM_0SGqGCCxHD0UsehX5bR1O6EA1QE7duroUrSitD2W/exec',
};
