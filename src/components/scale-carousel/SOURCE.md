# Reacticx Scale Carousel

Imported from [Reacticx](https://github.com/rit3zh/reacticx/tree/ca19ee82ee4ae29da5892f97452ec0b60549d65a/src/components/molecules/scale-carousel) at commit `ca19ee82ee4ae29da5892f97452ec0b60549d65a`. See the accompanying [MIT license](LICENSE).

The React Native 0.88 Android adaptation measures the container with `onLayout` and renders custom cards in an `Animated.FlatList`. Android snaps to absolute `snapToOffsets` to avoid accumulating pixel rounding. Fixed item layouts let the list restore the selected card when it rebuilds. Card scale, rotation, and opacity use the live scroll position.

`pageProgress` shares that position with Pagination. The carousel reports the selected index when the card settles and ignores stale callbacks. Pagination controls request movement through `scrollToPage(index)`. With reduced motion enabled, programmatic jumps are immediate and card transforms stay static. [Featured gallery behavior](../../../doc/architecture.md#精选画廊分页)
