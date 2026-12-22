import { geoCentroid } from 'd3-geo'
import { feature, merge } from 'topojson-client'
import world from 'world-atlas/countries-110m.json'

// Countries, with historic Palestine drawn as one shape (as on the real site).
const geoms = world.objects.countries.geometries
const parts = ['376', '275']
const palestine = {
  type: 'Feature',
  properties: { name: 'Palestine' },
  geometry: merge(world, geoms.filter((g) => parts.includes(g.id))),
}
export const COUNTRIES = [
  ...feature(world, { type: 'GeometryCollection', geometries: geoms.filter((g) => !parts.includes(g.id)) }).features,
  palestine,
].map((f) => ({ name: f.properties.name, feature: f, centre: geoCentroid(f) }))
