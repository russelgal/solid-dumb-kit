---
'@solid-dumb-kit/lightbox': patch
---

DumbLightbox: снятие лайтбокса больше не пишет в сигнал из `onCleanup` — только гасит таймер доводки. С Solid 2.0.5 такая запись в dev бросает `REACTIVE_WRITE_IN_OWNED_SCOPE`: закрытие лайтбокса роняло экран потребителя на 2.0.5 и новее.
