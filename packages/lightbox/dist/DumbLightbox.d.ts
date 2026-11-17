import type { JSX } from '@solidjs/web';
import { type CloseSideOption } from '@solid-dumb-kit/shared';
export type LightboxItem = {
    /** что показывать */
    url: string;
    /** подпись под картинкой */
    title?: string;
    /** мелкая версия: показывается, пока грузится большая, и в ленте кадров */
    preview?: string;
};
export type DumbLightboxProps = {
    items: Array<LightboxItem>;
    /** что открыто; `null` — закрыт */
    index: () => number | null;
    onIndexChange: (index: number | null) => void;
    /** анимировать открытие; по умолчанию да, но не при prefers-reduced-motion */
    animate?: boolean;
    /** свой низ: скачать, удалить, поделиться */
    actions?: (item: LightboxItem, index: number) => JSX.Element;
    /** сторона крестика; по умолчанию по платформе: macOS слева, иначе справа */
    closeSide?: CloseSideOption;
    /**
     * Докуда приближать. По умолчанию — до 1:1 пикселей оригинала (дальше уже
     * мыло), но не меньше 2× и не больше 8×.
     */
    maxZoom?: number;
    /** лента кадров внизу; по умолчанию показывается, когда картинок больше одной */
    strip?: boolean;
    /**
     * Наведение мышью на миниатюру сразу показывает её кадр — просмотр беглым
     * взглядом, без кликов. По умолчанию включено; пальца не касается.
     */
    hoverStrip?: boolean;
    class?: string;
};
export declare function DumbLightbox(props: DumbLightboxProps): JSX.Element;
