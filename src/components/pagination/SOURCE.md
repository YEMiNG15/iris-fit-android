# Reacticx Pagination

Imported from [Reacticx](https://github.com/rit3zh/reacticx/tree/ca19ee82ee4ae29da5892f97452ec0b60549d65a/src/components/molecules/Pagination) at commit `ca19ee82ee4ae29da5892f97452ec0b60549d65a`. See the accompanying [MIT license](LICENSE).

The React Native 0.88 Android adaptation uses local gesture coordinates for scrubbing, including RTL. Each dot has a touch target of at least 48 × 48 dp. When the dots cannot fit, the component uses previous and next buttons with a numeric counter.

With `pageProgress`, dot colors and widths follow the live scroll position. The numeric counter and the reduced-motion highlight change at the halfway point. Accessibility selection uses the confirmed index. Taps and scrubs request a carousel scroll through `onIndexChange`. [Featured gallery behavior](../../../doc/architecture.md#精选画廊分页)
