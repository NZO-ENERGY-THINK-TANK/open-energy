import EnergyCard from '@/features/energy/EnergyCard'

export default function ElectricitySectorSection() {
  return (
    <section
      id="electricity-sector"
      aria-labelledby="electricity-heading"
      className="scroll-mt-24 space-y-8 rounded-[20px] border border-[#DEDEDE]/70 bg-[#FDFBF6] p-5 md:scroll-mt-36 md:rounded-[40px] md:px-[60px] md:py-[50px]"
    >
      <div>
        <h2
          id="electricity-heading"
          className="text-2xl font-extrabold text-[#276E4E] md:text-3xl"
        >
          משק החשמל בישראל
        </h2>
        <div className="my-3 h-1 w-[46px] bg-[#276E4E] md:my-5" />
        <p className="max-w-[1043px] text-base text-[#484C56] md:text-xl">
          למשק החשמל בישראל מספר מקורות ייצור – חלקם מתחדשים, כמו אנרגיית שמש,
          רוח, ביו גז, וחלקם פוסיליים – פחם, גז וסולר. בחלק זה ניתן לעקוב אחר
          תמהיל הייצור המשקי, מחירי החשמל, ושוק המספקים הפרטיים.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <EnergyCard resource="overview" />
        <EnergyCard resource="production-mix" />
      </div>
    </section>
  )
}
