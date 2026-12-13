/**
 * Port for resolving coordinates into the nearest transit stop.
 */
export class LocationProvider {
  async resolveStop(_lat, _lng) {
    throw new Error('LocationProvider.resolveStop() no implementado');
  }
}
