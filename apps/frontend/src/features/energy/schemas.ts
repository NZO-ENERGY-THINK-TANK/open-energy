import { z } from 'zod'

const dates = z.object({ start_date: z.iso.date(), end_date: z.iso.date() })
const fossil = z.object({
  coal: z.number(),
  natural_gas: z.number(),
  diesel: z.number(),
  fuel_oil: z.number(),
})
const renewable = z.object({
  biogas: z.number(),
  wind: z.number(),
  pv_storage: z.number(),
  thermo: z.number(),
})
const other = z.object({ other: z.number(), pumped_storage: z.number() })

// Noga reports סולר separately from diesel. Both are fossil fuels, unlike thermo.
function sources(
  fuels: z.infer<typeof fossil>,
  soler: number,
  renewables: z.infer<typeof renewable>,
  photovoltaic: number,
  storage: z.infer<typeof other>,
) {
  return {
    coal: fuels.coal,
    natural_gas: fuels.natural_gas,
    diesel: fuels.diesel + soler,
    fuel_oil: fuels.fuel_oil,
    photovoltaic,
    biogas: renewables.biogas,
    wind: renewables.wind,
    pv_storage: renewables.pv_storage,
    thermo: renewables.thermo,
    other_source: storage.other,
    pumped_storage: storage.pumped_storage,
  }
}

export const overview = dates.extend({
  total: z.number(),
  level1: z.object({
    non_renewables: z.number(),
    renewables: z.number(),
    other: z.number(),
  }),
  level2: z
    .object({
      non_renewables: fossil.extend({ solar: z.number() }),
      renewables: renewable.extend({ photovoltaic: z.number() }),
      other,
    })
    .transform(({ non_renewables, renewables, other }) =>
      sources(
        non_renewables,
        non_renewables.solar,
        renewables,
        renewables.photovoltaic,
        other,
      ),
    ),
})

const point = z
  .object({
    period: z.string().min(1),
    non_renewables_mw: z.number(),
    renewables_mw: z.number(),
    other_mw: z.number(),
    level2: z.object({
      'Non-renewables': fossil.extend({ solar_thermal: z.number() }),
      Renewables: renewable.extend({ photoVoltaic: z.number() }),
      Other: other,
    }),
  })
  .transform(
    ({ period, non_renewables_mw, renewables_mw, other_mw, level2 }) => {
      const fuels = level2['Non-renewables']
      const { Renewables, Other } = level2
      return {
        period,
        non_renewables: non_renewables_mw,
        renewables: renewables_mw,
        other: other_mw,
        ...sources(
          fuels,
          fuels.solar_thermal,
          Renewables,
          Renewables.photoVoltaic,
          Other,
        ),
      }
    },
  )

export const production = dates.extend({ series: z.array(point) })
export type Overview = z.infer<typeof overview>
export type ProductionPoint = z.infer<typeof point>
