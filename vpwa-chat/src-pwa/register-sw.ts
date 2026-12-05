if ('serviceWorker' in navigator) {
  void navigator.serviceWorker
    .register(import.meta.env.QUASAR_SERVICE_WORKER_FILE)
    .catch((error) => {
      console.error('Could not register the VPWA Chat service worker.', error);
    });
}
