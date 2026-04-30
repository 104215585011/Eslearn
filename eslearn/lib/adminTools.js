export function canAccessAdmin(userId, adminUserIds) {
  return Boolean(userId && adminUserIds.includes(userId));
}

export function parseTrackNumber(filename) {
  const basename = filename.replace(/\.[^.]+$/, "");
  const ranged = basename.match(/(?:^|[^\d])(\d{1,3}-\d{1,3})(?:[^\d]|$)/);
  if (ranged) {
    return ranged[1];
  }
  const padded = basename.match(/(?:^|[^\d])(\d{2,3})(?:[^\d]|$)/);
  if (padded) {
    return padded[1];
  }
  const plain = basename.match(/(?:track|audio|trk)[^\d]*(\d{1,3})/i);
  return plain?.[1] ?? null;
}

export function markerStats(markers) {
  return markers.reduce(
    (stats, marker) => {
      stats.total += 1;
      if (!marker.metadata?.audio_path) {
        stats.missingAudio += 1;
      } else if (marker.metadata?.confirmed) {
        stats.confirmed += 1;
      } else {
        stats.pending += 1;
      }
      return stats;
    },
    { confirmed: 0, pending: 0, missingAudio: 0, total: 0 },
  );
}
