'use strict';

window.App = window.App || {};

(function () {
  function bootstrap() {
    if (window.App.ThreeSceneManager) {
      window.App.ThreeSceneManager.init();
    }
    if (window.App.AnimationManager) {
      window.App.AnimationManager.init();
    }
    if (window.App.PresentationManager) {
      window.App.PresentationManager.init();
    }
    if (window.App.InteractionManager) {
      window.App.InteractionManager.init();
    }
    if (window.App.NavigationManager) {
      window.App.NavigationManager.init();
    }

    if (typeof lucide !== 'undefined') {
      lucide.createIcons();
    }

    window.addEventListener('beforeunload', () => {
      if (window.App.ThreeSceneManager) {
        window.App.ThreeSceneManager.dispose();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
