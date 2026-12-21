/// Between map tiles and the flat picture. One tile is 96 x 48 units wide.
library;

import 'dart:ui';

const double tileHalfWidth = 48;
const double tileHalfHeight = 24;

/// The back corner of tile ([x], [y]), raised by [z].
Offset isoPoint(double x, double y, [double z = 0]) =>
    Offset((x - y) * tileHalfWidth, (x + y) * tileHalfHeight - z);

/// The tile under a point on the ground, with fractions.
Offset tileAt(Offset point) => Offset(
  (point.dx / tileHalfWidth + point.dy / tileHalfHeight) / 2,
  (point.dy / tileHalfHeight - point.dx / tileHalfWidth) / 2,
);

/// The outline of a rectangle of tiles.
Path tileRect(double x, double y, double width, double height) =>
    Path()..addPolygon([
      isoPoint(x, y),
      isoPoint(x + width, y),
      isoPoint(x + width, y + height),
      isoPoint(x, y + height),
    ], true);

/// The outline of a block of tiles that is [z] high, for finding what a tap
/// on a tall building means.
Path blockOutline(double x, double y, double size, double z) =>
    Path()..addPolygon([
      isoPoint(x, y, z),
      isoPoint(x + size, y, z),
      isoPoint(x + size, y),
      isoPoint(x + size, y + size),
      isoPoint(x, y + size),
      isoPoint(x, y + size, z),
    ], true);
