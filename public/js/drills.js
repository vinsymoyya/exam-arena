const numberFormat = new Intl.NumberFormat('en-IN',{ useGrouping:false, maximumFractionDigits:8 });
const fixed = value => numberFormat.format(Object.is(value,-0) ? 0 : value);
const make = (prompt, value, unit, method, distractors = []) => {
  const choices = [...new Set([value,...distractors,value*2,value/2,value*3,value+1,value+2,value+3].map(fixed))].slice(0,4);
  return { prompt, options:choices.map(n => n + (unit ? ' ' + unit : '')), answer:0, explanation:method + ' The result is ' + choices[0] + (unit ? ' ' + unit : '') + '.' };
};
const f = fixed;
export const drills = {
  arithmetic: [
    (a,b,c) => make(`Three batches contain ${a}, ${b} and ${c} forms. How many forms are there altogether?`,a+b+c,'forms','Add the sizes of the three disjoint batches.',[a+b,b+c,a+c]),
    (a,b,c) => make(`Each of ${a} counters checks ${b} forms in an hour. How many forms can all the counters check in ${c} hours at that rate?`,a*b*c,'forms','Multiply counters × hourly rate × hours.',[a*b,a*c,b*c]),
    (a,b,c) => make(`A practice set awards ${a} points per correct answer and deducts ${b} points per incorrect answer. A candidate gets ${c+60} right and one wrong. What is the net score?`,a*(c+60)-b,'points','Multiply the correct answers by the reward, then subtract one penalty.',[a*(c+60),a*(c+60)+b]),
    (a,b,c) => make(`A fee of ₹${a*100+b} is raised by ${c}%. What is the increase?`,(a*100+b)*c/100,'₹',`Multiply the original fee by ${c}/100.`)
  ],
  reasoning: [
    (a,b,c) => make(`A queue has ${a+b+c} people. Asha is ${a}th from the front and Bala is ${b}th from the rear. If Asha is ahead of Bala, how many people stand between them?`,c,'people','Bala is at position total − rear rank + 1. Subtract Asha’s position and exclude the two endpoints.',[c+1,c+2]),
    (a,b,c) => make(`An arithmetic sequence starts at ${a} and advances by ${b} each step. What is term ${c+3}?`,a+b*(c+2),'','The nth term is starting value + (n − 1) times the common difference.',[a+b*(c+3),b*(c+2)]),
    (a,b,c) => make(`A person walks 50 m east, then ${a} m east, ${b} m east and finally ${c} m west. What is their signed eastward displacement?`,50+a+b-c,'m','East is positive. Add the eastward legs and subtract the westward distance.',[50+a+b+c,a+b+c,50+a+b]),
    (a,b,c) => make(`A record has three independent fields with ${a}, ${b} and ${c+1} eligible values. How many possible records can be formed using one value per field?`,a*b*(c+1),'','Multiply the independent counts.',[a+b+c+1,a*b])
  ],
  data: [
    (a,b,c) => make(`A district recorded ${a*2} licences in April, ${b*2} in May and ${c*2} in June. What is the average per month? Round to two decimals.`,Math.round((a+b+c)*200/3)/100,'licences','Sum the three observations and divide by 3.',[a+b+c,(a+b+c)*2]),
    (a,b,c) => make(`A survey finds ${a} rural responses and ${b} urban responses for proposal A, plus ${c} rural responses for proposal B. What percentage of the responses are for proposal B? Round to two decimals.`,Math.round(10000*c/(a+b+c))/100,'%','Divide the proposal B count by the total response count and multiply by 100.',[Math.round(10000*c/(a+c))/100]),
    (a,b,c) => make(`A project spends ₹${a*100+b} lakh out of a budget of ₹${(a+c)*100+b} lakh. What amount remains?`,c*100,'lakh','Subtract expenditure from the budget.',[c,a+b,a*100]),
    (a,b,c) => make(`An employment fair has ${a} rooms with ${b} seats each, plus ${c} accessible seats in a separate room. What is the total seating capacity?`,a*b+c,'seats','Calculate the equal room capacity, then add the separate seats.',[a*b,a+b+c])
  ],
  finance: [
    (a,b,c) => make(`On a principal of ₹${a*100+b*10}, find simple interest for ${c} months at 12% per year.`,(a*100+b*10)*c/100,'₹','12% per year at simple interest is 1% of the principal for each month.'),
    (a,b,c) => make(`An account starts with ₹${a*1000}, receives a deposit of ₹${b*100}, and pays a bill of ₹${c*10}. What is left?`,a*1000+b*100-c*10,'₹','Add the deposit and subtract the bill.',[a*1000+b*100,a*1000-c*10]),
    (a,b,c) => make(`A monthly income of ₹${a*10000} must cover rent of ₹${b*500} and travel of ₹${c*50}. How much remains before other expenses?`,a*10000-b*500-c*50,'₹','Subtract both expenses from the monthly income.',[a*10000-b*500,a*10000-c*50])
  ],
  mechanics: [
    (a,b,c) => make(`Two collinear pulls of ${a*10} N and ${b*10} N act east on a trolley. A pull of ${c*10} N acts west. Find the signed eastward resultant.`,(a+b-c)*10,'N','Take east as positive and sum the signed forces.',[(a+b+c)*10,(a+c)*10,Math.abs(a+b-c)*20]),
    (a,b,c) => make(`A machine exerts ${a*10} N at a perpendicular lever arm of ${b} cm. A second force of ${c*10} N at the same arm acts in the same rotational sense. Find the combined moment.`,(a+c)*b/10,'N·m','Add the moments and convert the lever arm from centimetres to metres.',[a*b/10,c*b/10,(a+c)*b]),
    (a,b,c) => make(`A load of ${a} kg and a container of ${b} kg accelerate horizontally at ${c/10} m/s². What is the net horizontal force on the pair?`,(a+b)*c/10,'N','Use F = ma with the combined mass.',[a*c/10,b*c/10,(a+b)*c])
  ],
  strength: [
    (a,b,c) => make(`A ${a*100+b*10} N axial force acts on a bar with area ${c*20} mm². Calculate the direct normal stress in MPa to two decimals.`,Math.round((a*100+b*10)*100/(c*20))/100,'MPa','Divide force by area. One newton per square millimetre equals one megapascal.'),
    (a,b,c) => make(`A ${a+b/10} m bar lengthens by ${c/10} mm. Find the axial strain to the nearest microstrain.`,Math.round((c/10)/(a+b/10)*1000),'με','Use extension divided by original length, then convert the dimensionless strain to microstrain.'),
    (a,b,c) => make(`A rectangular beam is ${a*10+b} mm wide and ${c*10+40} mm deep. What is its centroidal second moment of area about the axis parallel to its width? Round to one decimal.`,Math.round((a*10+b)*(c*10+40)**3/12*10)/10,'mm⁴','For a rectangular section, I = b h³/12 about the centroidal axis parallel to the base.')
  ],
  structures: [
    (a,b,c) => make(`A simply supported beam spans ${(a*10+b)/100} m. A central point load of ${c*4} kN acts on it. Find the maximum moment magnitude.`,c*(a*10+b)/100,'kN·m','The reactions are equal. For a central point load, the maximum moment is PL/4.'),
    (a,b,c) => make(`A cantilever has two vertical downward loads of ${a} kN and ${b} kN. Both act at a distance of ${c/10} m from the fixed end. Find the fixed-end moment magnitude.`,(a+b)*c/10,'kN·m','Sum force times perpendicular distance for the two loads.',[a*c/10,b*c/10]),
    (a,b,c) => make(`A simply supported span of ${a+b/10} m carries a full-span UDL of ${c} kN/m. Find the maximum bending moment to two decimals.`,Math.round(c*(a+b/10)**2/8*100)/100,'kN·m','Symmetry puts the peak at midspan. For a full-span UDL on simple supports, Mmax = wL²/8.')
  ],
  concrete: [
    (a,b,c) => make(`A slab is ${a/10} m wide, ${b/10} m long and ${c+80} mm thick. What is its concrete volume?`,a*b*(c+80)/100000,'m³','Convert the thickness to metres and multiply the three dimensions.'),
    (a,b,c) => make(`A batch uses ${a*10+b} kg of cement. The specified water–cement ratio by mass for this exercise is ${(c+30)/100}. Find the free water mass.`,(a*10+b)*(c+30)/100,'kg','Multiply the cement mass by the stated water–cement ratio.'),
    (a,b,c) => make(`A pour requires ${a+b/100} m³ of concrete. Add ${c} L for measured placement losses. What total volume is needed in litres?`,a*1000+b*10+c,'L','Multiply cubic metres by 1,000 and add the separate allowance.')
  ],
  soils: [
    (a,b,c) => make(`A soil container weighs ${c} g. The gross moist and dry weights are ${a+b*10+c} g and ${b*10+c} g. Find gravimetric water content to two decimals.`,Math.round(a*1000/b)/100,'%','Subtract gross dry mass from gross moist mass for water mass. Divide by dry soil mass without the container and multiply by 100.'),
    (a,b,c) => make(`A soil sample with bulk volume ${a*10+b} cm³ contains ${c} cm³ of voids. Find the porosity as a percentage to two decimals.`,Math.round(c*10000/(a*10+b))/100,'%','Porosity is void volume divided by the total volume, expressed here as a percentage.'),
    (a,b,c) => make(`At a soil point, a surface surcharge of ${a} kPa adds to overburden stress of ${b+65} kPa. Pore pressure is ${c} kPa. Find the vertical effective stress.`,a+b+65-c,'kPa','Add total vertical stresses and subtract pore-water pressure.',[a+b+65,a+b+65+c])
  ],
  foundations: [
    (a,b,c) => make(`A concentric footing load is ${a*100+b*10} kN. Contact area is ${c} m². Assuming uniform contact pressure, find its magnitude to two decimals.`,Math.round((a*100+b*10)*100/c)/100,'kPa','Average pressure equals force divided by area, and kN/m² equals kPa.'),
    (a,b,c) => make(`A footing is ${a/10} m wide and ${b/10} m long and applies a uniform ${c*5} kPa contact pressure. Find the vertical resultant.`,a*b*c/20,'kN','Multiply uniform pressure by the loaded area.'),
    (a,b,c) => make(`A test pile settles ${a+b/100} mm under load and rebounds by ${c/100} mm after unloading. What is the residual settlement?`,a+(b-c)/100,'mm','Residual settlement is the total displacement minus the recovered displacement.')
  ],
  hydraulics: [
    (a,b,c) => make(`Parallel pipes deliver ${a/10}, ${b/10} and ${c/10} m³/s into one junction at steady state. Find the combined outflow.`,(a+b+c)/10,'m³/s','Apply continuity at the junction and add the three inflows.',[(a+b)/10,(b+c)/10]),
    (a,b,c) => make(`A rectangular channel of width ${a/10} m has depth ${b/10} m and section-average velocity ${c/10} m/s. Compute its discharge.`,a*b*c/1000,'m³/s','Multiply flow area by average velocity. For a rectangular section, area is width times depth.'),
    (a,b,c) => make(`A gauge measures ${a*10+b} kPa at a tap. The local atmospheric pressure is ${c+75} kPa. What is the absolute pressure?`,a*10+b+c+75,'kPa','Absolute pressure equals atmospheric pressure plus gauge pressure.')
  ],
  hydrology: [
    (a,b,c) => make(`A storm deposits ${a} mm over ${b} hectares. The depth-equivalent loss is ${a*c/100} mm. Find the direct runoff volume under these assumptions.`,a*b*(100-c)/10,'m³','Subtract the loss depth. One millimetre over a hectare equals 10 cubic metres.'),
    (a,b,c) => make(`Hourly rainfall depths are ${a}, ${b} and ${c} mm. What is the total storm depth?`,a+b+c,'mm','Add the depths over the consecutive, nonoverlapping hours.',[a+b,b+c,a+c]),
    (a,b,c) => make(`A reservoir receives ${a*100+b} m³ during an hour. Releases are ${c*10} m³. Ignoring other losses, what is the change in storage?`,a*100+b-c*10,'m³','Use the water balance: change in storage equals inflow minus outflow.')
  ],
  survey: [
    (a,b,c) => make(`A benchmark has level ${a+100} m. Backsight and foresight on the same setup are ${b/10} m and ${c/10} m. Find the next point’s reduced level.`,a+100+(b-c)/10,'m','Height of instrument equals benchmark plus backsight. Subtract foresight to get the new reduced level.',[a+100+(c-b)/10,a+100+b/10]),
    (a,b,c) => make(`A plan uses a representative fraction of 1:${a*1000+b*100}. A line measures ${c} centimetres on the plan. Find its horizontal ground length.`,(a*1000+b*100)*c/100,'m','Multiply the plan length by the scale denominator, then convert centimetres to metres.'),
    (a,b,c) => make(`A total-station traverse moves ${a} m north and then ${b} m north, followed by ${c} m south. Find the signed northing change.`,a+b-c,'m','Add positive northing increments and subtract the southward leg.')
  ],
  transport: [
    (a,b,c) => make(`A road counter measures ${a*10} cars, ${b} buses and ${c} trucks in one hour. If the assumed factors are 1, 3 and 2 PCU respectively, find the hourly flow.`,a*10+b*3+c*2,'PCU/h','Multiply each vehicle count by its given equivalence factor and add the three results.'),
    (a,b,c) => make(`A road climbs ${a+b/100} m over a horizontal distance of ${c*50} m. Find the percentage grade to two decimals.`,Math.round((a+b/100)*10000/(c*50))/100,'%','Grade is vertical rise divided by horizontal run, multiplied by 100.'),
    (a,b,c) => make(`A link records ${a*20+b} vehicles in ${c+15} minutes. If the flow rate stays constant, what is the equivalent hourly rate to the nearest vehicle?`,Math.round((a*20+b)*60/(c+15)),'vehicles/h','Multiply the observed count by 60 minutes divided by the observation duration.')
  ],
  environment: [
    (a,b,c) => make(`A treatment plant mixes ${a*100} L of water at concentration ${b} mg/L with ${c*100} L of solute-free water. Find the resulting concentration to two decimals.`,Math.round(a*b*100/(a+c))/100,'mg/L','The solute mass stays constant. Divide the original solute mass by the combined volume.'),
    (a,b,c) => make(`A tank holds ${a*100+b} m³. The inlet rate is ${c+2} m³/h. Under steady operation, find theoretical detention time to two decimals.`,Math.round((a*100+b)*100/(c+2))/100,'h','Theoretical detention time is volume divided by flow rate.'),
    (a,b,c) => make(`A plant receives ${a*100+b} m³/day of wastewater with a pollutant concentration of ${c*5} mg/L. Find the daily pollutant load.`,(a*100+b)*c/200,'kg/day','Multiply the flow by concentration and divide by 1,000 to convert m³/day × mg/L to kg/day.')
  ],
  estimating: [
    (a,b,c) => make(`A road work order includes ${a*10+b} m³ of excavation at ₹${c*50} per m³. What is the amount before tax?`,(a*10+b)*c*50,'₹','Multiply the measured quantity by the unit rate.'),
    (a,b,c) => make(`A team lays ${a} m of pipe per shift for ${b} shifts. A second team lays ${c} m in total. How many metres were laid?`,a*b+c,'m','Find the first team’s output by multiplication and add the second team’s measured total.'),
    (a,b,c) => make(`A site estimate includes ${a*100+b} m² of flooring. Add ${c}% for handling allowance. Find the total quantity.`,(a*100+b)*(100+c)/100,'m²','Multiply net quantity by one plus the allowance expressed as a fraction.')
  ],
  project: [
    (a,b,c) => make(`A sequential activity chain has durations ${a}, ${b} and ${c} days. If the first activity starts on day zero, when is the chain complete?`,a+b+c,'days','Sequential activities cannot overlap under these assumptions. Add their durations.'),
    (a,b,c) => make(`An activity starts at time ${a} and needs ${b} days. Its latest allowable finish is ${a+b+c} days. Find total float given this is the earliest start.`,c,'days','Earliest finish is earliest start plus duration. Total float is latest finish minus earliest finish.'),
    (a,b,c) => make(`On a project, ${a} packages cost ₹${b*1000} each, plus ₹${c*100} in shared testing. Calculate total direct cost.`,a*b*1000+c*100,'₹','Add shared testing to all package costs.')
  ],
  mechanical: [
    (a,b,c) => make(`A device receives ${a*100+b} kJ of energy and loses ${c} kJ as heat. Find useful energy assuming no other losses.`,a*100+b-c,'kJ','Apply the energy balance by subtracting the heat loss from the input.'),
    (a,b,c) => make(`A drive transmits torque ${a*10+b} N·m at angular speed ${c} rad/s. Find shaft power.`,(a*10+b)*c,'W','For rotation, power equals torque times angular speed.'),
    (a,b,c) => make(`A heat transfer exercise specifies ${a} kg of fluid, specific heat ${b/10} kJ/(kg·K), and a ${c} K temperature rise. Find the sensible heat gained.`,a*b*c/10,'kJ','Use Q = mcpΔT for a stated constant specific heat.')
  ],
  electrical: [
    (a,b,c) => make(`Three ideal series resistors have values ${a}, ${b} and ${c} Ω. Find equivalent resistance.`,a+b+c,'Ω','Resistance adds in a series circuit.',[a+b,b+c,a+c]),
    (a,b,c) => make(`A DC supply provides ${a*10+b} V to a resistive load drawing ${c/10} A. Find the input power.`,(a*10+b)*c/10,'W','For steady DC, electrical power is voltage times current.'),
    (a,b,c) => make(`A DC circuit uses two series resistors of ${a} Ω and ${b} Ω and carries ${c/10} A. Find the total potential drop.`,(a+b)*c/10,'V','Add the series resistances, then apply Ohm’s law.')
  ],
  electronics: [
    (a,b,c) => make(`An amplifier stage has a voltage gain of ${a+b/10} V/V. The input amplitude is ${c} mV. Find the output amplitude while in the linear range.`,(a+b/10)*c,'mV','Multiply the input amplitude by the linear voltage gain.'),
    (a,b,c) => make(`A clock runs at ${a*100+b} Hz. How many cycles occur in ${c} seconds?`,(a*100+b)*c,'cycles','Frequency is cycles per second, so multiply frequency by elapsed time.'),
    (a,b,c) => make(`A combined signal allocates ${a}, ${b} and ${c} kHz to three non-overlapping adjacent bands. What total bandwidth is allocated?`,a+b+c,'kHz','Sum the widths of the adjacent bands.')
  ],
  computing: [
    (a,b,c) => make(`A processor stores ${a*100+b} records of ${c} bytes each without overhead. How many bytes are stored?`,(a*100+b)*c,'bytes','Multiply record count by bytes per record.'),
    (a,b,c) => make(`A process runs three sequential steps taking ${a}, ${b} and ${c} milliseconds. Find its total wall-clock time under these assumptions.`,a+b+c,'ms','Elapsed times add for sequential steps.',[a+b,b+c,a+c]),
    (a,b,c) => make(`A binary packet has ${a*8+b} payload bytes and ${c} header bytes. How many bits does the complete packet contain?`,(a*8+b+c)*8,'bits','First add the bytes. Each byte contains eight bits.')
  ]
};
export function generatedQuestion(kind, serial, id, choice = serial) {
  const list = drills[kind] ?? drills.data;
  const digits = [serial%59+5,Math.floor(serial/59)%59+6,Math.floor(serial/3481)+1];
  return { id, ...list[choice % list.length](...digits) };
}
