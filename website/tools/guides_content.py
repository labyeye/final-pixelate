# Content for blog/<slug>.html guide pages. Built by tools/build-guides.py.
# Keep facts checkable: rates, thresholds and dates must match official sources (epfindia.gov.in, esic.gov.in).
PRODUCT = '../products/attendance-payroll-software.html'

GUIDES = [
{
'slug': 'pf-esi-calculation-guide',
'title': 'PF & ESI Calculation Guide for Employers (2026) | Nest HR',
'h1': 'PF and ESI Calculation: A Simple Guide for Employers',
'desc': 'How to calculate PF and ESI for employees in India: who is covered, 2026 rates, the 50% wage rule, three worked salary examples and due dates.',
'sub': 'Who is covered, what the rates are, and three worked salary examples. Updated 14 December 2026.',
'date': '2026-12-14',
'body': f'''
<p>Every month, an employer registered for PF and ESI has to work out two deductions for each employee, add the employer's share, and deposit everything by the 15th of the next month. The rules are simple once you see them with real numbers. This guide covers who is covered, the rates, three worked examples, and the mistakes we see most often when businesses move payroll off Excel.</p>

<div class="g-note"><b>Check before you file.</b> Rates and limits here are the ones in force in December 2026. Wage ceilings get revised from time to time, and rules under the Code on Social Security, 2020 are still being rolled out. Confirm on <a href="https://www.epfindia.gov.in" rel="nofollow noopener" target="_blank">epfindia.gov.in</a> and <a href="https://www.esic.gov.in" rel="nofollow noopener" target="_blank">esic.gov.in</a>, or with your CA.</div>

<h2>Who has to be covered by PF</h2>
<ul>
<li>Establishments with <b>20 or more employees</b> must register with EPFO. Smaller ones can register voluntarily.</li>
<li>Every employee whose PF wages (basic + DA) are <b>₹15,000 a month or less</b> must be enrolled.</li>
<li>An employee earning more than ₹15,000 at joining, who has never been a PF member before, can be kept out. Once someone is a member, they stay a member even if their salary goes up.</li>
</ul>

<h2>Who has to be covered by ESI</h2>
<ul>
<li>ESI applies to establishments with <b>10 or more employees</b> in areas where the scheme is notified, which is now most of India.</li>
<li>Employees whose gross monthly wages are <b>₹21,000 or less</b> are covered (₹25,000 for employees with a disability).</li>
<li>Coverage runs by contribution period: April to September and October to March. If an employee is covered at the start of a period, contributions continue until that period ends, even if their salary crosses the limit in between.</li>
</ul>

<h2>The rates at a glance</h2>
<div class="g-table"><table>
<tr><th>Contribution</th><th>Paid by</th><th>Rate</th><th>Calculated on</th></tr>
<tr><td>EPF</td><td>Employee</td><td>12%</td><td>PF wages (basic + DA)</td></tr>
<tr><td>EPS (pension)</td><td>Employer</td><td>8.33%</td><td>PF wages up to ₹15,000, so at most ₹1,250</td></tr>
<tr><td>EPF, employer balance</td><td>Employer</td><td>12% minus the EPS amount</td><td>PF wages</td></tr>
<tr><td>EPF admin charges</td><td>Employer</td><td>0.50%</td><td>PF wages</td></tr>
<tr><td>EDLI (insurance)</td><td>Employer</td><td>0.50%</td><td>PF wages up to ₹15,000, so at most ₹75</td></tr>
<tr><td>ESI</td><td>Employee</td><td>0.75%</td><td>Gross wages</td></tr>
<tr><td>ESI</td><td>Employer</td><td>3.25%</td><td>Gross wages</td></tr>
</table></div>
<p>Two exceptions: some establishments (those with fewer than 20 employees and certain notified industries) pay PF at 10% instead of 12%. Employees whose average daily wage is ₹176 or less do not pay the ESI employee share, but the employer still pays 3.25%.</p>

<h2>What counts as "wages"</h2>
<p><b>For PF</b>, wages mean basic pay plus dearness allowance (and retaining allowance, if any). HRA, conveyance, bonus and overtime are not included.</p>
<p><b>For ESI</b>, wages mean gross monthly pay, including HRA and most allowances. Overtime is counted when you calculate the contribution, but not when you check whether the employee is under the ₹21,000 limit.</p>
<p><b>The 50% rule.</b> The new labour codes came into force on 21 November 2025. Under the Code on Social Security, the allowances left out of "wages" cannot be more than 50% of total pay. If they are, the extra is added back to wages. A salary structure with a very low basic (say 30% of gross) now attracts PF on the excess. If your structures were designed to keep basic low, review them with your CA.</p>

<h2>Example 1: gross salary of ₹20,000 (PF and ESI both apply)</h2>
<p>Basic + DA ₹14,000, HRA ₹4,000, other allowance ₹2,000. The allowances (₹6,000) are 30% of gross, under the 50% limit, so PF wages stay at ₹14,000.</p>
<div class="g-table"><table>
<tr><th>Item</th><th>Working</th><th class="n">Amount</th></tr>
<tr><td>Employee PF</td><td>12% × 14,000</td><td class="n">₹1,680</td></tr>
<tr><td>Employee ESI</td><td>0.75% × 20,000</td><td class="n">₹150</td></tr>
<tr><td><b>Deducted from salary</b></td><td></td><td class="n"><b>₹1,830</b></td></tr>
<tr><td>Employer EPS</td><td>8.33% × 14,000</td><td class="n">₹1,166</td></tr>
<tr><td>Employer EPF</td><td>1,680 − 1,166</td><td class="n">₹514</td></tr>
<tr><td>Admin charges</td><td>0.5% × 14,000</td><td class="n">₹70</td></tr>
<tr><td>EDLI</td><td>0.5% × 14,000</td><td class="n">₹70</td></tr>
<tr><td>Employer ESI</td><td>3.25% × 20,000</td><td class="n">₹650</td></tr>
<tr><td><b>Employer cost on top of salary</b></td><td></td><td class="n"><b>₹2,470</b></td></tr>
</table></div>
<p>Net pay before professional tax and TDS is ₹18,170. Cost to company is ₹22,470.</p>

<h2>Example 2: basic of ₹25,000 (PF only)</h2>
<p>Basic + DA ₹25,000, HRA ₹10,000, other ₹5,000, so gross is ₹40,000. ESI does not apply because gross is above ₹21,000. For PF, the employer can contribute on the ₹15,000 ceiling, or on the full basic if employer and employee agree to it.</p>
<div class="g-table"><table>
<tr><th>Item</th><th class="n">On ₹15,000 ceiling</th><th class="n">On full ₹25,000</th></tr>
<tr><td>Employee PF (12%)</td><td class="n">₹1,800</td><td class="n">₹3,000</td></tr>
<tr><td>Employer EPS (capped)</td><td class="n">₹1,250</td><td class="n">₹1,250</td></tr>
<tr><td>Employer EPF (12% minus EPS)</td><td class="n">₹550</td><td class="n">₹1,750</td></tr>
<tr><td>Admin charges (0.5%)</td><td class="n">₹75</td><td class="n">₹125</td></tr>
<tr><td>EDLI (capped)</td><td class="n">₹75</td><td class="n">₹75</td></tr>
<tr><td><b>Employer total</b></td><td class="n"><b>₹1,950</b></td><td class="n"><b>₹3,200</b></td></tr>
</table></div>
<p>EPS stays at ₹1,250 in both cases. Everything above it goes to the employee's EPF account.</p>

<h2>Example 3: four days of leave without pay</h2>
<p>Basic ₹12,000, gross ₹18,000. The employee was paid for 26 of 30 days. PF and ESI are calculated on what was actually earned that month, not on the full salary.</p>
<div class="g-table"><table>
<tr><th>Item</th><th>Working</th><th class="n">Amount</th></tr>
<tr><td>Earned basic</td><td>12,000 × 26 ÷ 30</td><td class="n">₹10,400</td></tr>
<tr><td>Earned gross</td><td>18,000 × 26 ÷ 30</td><td class="n">₹15,600</td></tr>
<tr><td>Employee PF</td><td>12% × 10,400</td><td class="n">₹1,248</td></tr>
<tr><td>Employee ESI</td><td>0.75% × 15,600</td><td class="n">₹117</td></tr>
<tr><td>Employer EPS / EPF</td><td>8.33% × 10,400, then the balance</td><td class="n">₹866 / ₹382</td></tr>
<tr><td>Admin + EDLI</td><td>0.5% + 0.5% × 10,400</td><td class="n">₹52 + ₹52</td></tr>
<tr><td>Employer ESI</td><td>3.25% × 15,600</td><td class="n">₹507</td></tr>
</table></div>
<p>This is where most errors start. If the attendance register is wrong, the earned wages are wrong, so PF and ESI are wrong too. EPFO rounds each contribution to the nearest rupee. ESIC rounds contributions up to the next rupee.</p>

<h2>Due dates</h2>
<ul>
<li><b>EPF:</b> file the ECR and pay on the EPFO employer portal by the <b>15th</b> of the following month.</li>
<li><b>ESI:</b> pay on the ESIC portal by the <b>15th</b> of the following month.</li>
<li>Late payment attracts interest and damages on both, so treat the 15th as a hard deadline.</li>
</ul>

<h2>Common mistakes</h2>
<ol>
<li>Keeping basic artificially low. The 50% rule now adds the excess back.</li>
<li>Calculating on the full monthly salary instead of earned salary after leave without pay.</li>
<li>Stopping ESI as soon as a raise crosses ₹21,000, instead of at the end of the contribution period.</li>
<li>Capping EPS at ₹1,250 but forgetting to move the rest of the employer's 12% into EPF.</li>
<li>New joiners without a UAN or with incomplete KYC, which holds up the monthly ECR.</li>
</ol>

<h2>How Nest HR handles this</h2>
<p><a href="{PRODUCT}">Nest HR</a> keeps attendance, leave and overtime in the same system as payroll. When you run payroll it calculates PF, ESI and TDS from the days actually worked, so the working in the examples above happens for every employee automatically. Payslips go to employees on WhatsApp. Nest HR is free for up to 10 employees.</p>

<h2>Frequently asked questions</h2>
<h3>Is PF deducted on gross salary?</h3>
<p>No. PF is calculated on basic plus DA. Under the 50% rule, though, if allowances are more than half of total pay, the excess is added to PF wages.</p>
<h3>Does ESI apply if salary is above ₹21,000?</h3>
<p>Not for a new employee. An existing employee who crosses ₹21,000 in the middle of a contribution period stays covered until that period ends.</p>
<h3>Can an employee choose not to have PF?</h3>
<p>Only if their PF wages were above ₹15,000 when they joined and they have never been a PF member before.</p>
''',
},
{
'slug': 'biometric-vs-face-vs-gps-attendance',
'title': 'Biometric vs Face vs GPS Attendance | Nest HR Guide',
'h1': 'Biometric vs Face Recognition vs GPS Attendance: Which Should You Use?',
'desc': 'Compare fingerprint biometric, face recognition and GPS mobile attendance on cost, accuracy, field staff and privacy, with recommendations by business type.',
'sub': 'A plain comparison of cost, accuracy and fit for offices, factories, shops and field teams. Updated 14 December 2026.',
'date': '2026-12-14',
'body': f'''
<p>The attendance method you pick decides how much you spend on hardware, how often employees dispute their attendance, and whether field staff can mark attendance at all. Here is how the three common methods compare, and when it makes sense to combine them.</p>

<h2>How each method works</h2>
<h3>Fingerprint biometric devices</h3>
<p>A device is mounted at the entrance. Employees place a finger to punch in and out, and the attendance software pulls the punches from the device.</p>
<ul>
<li><b>Good:</b> very hard for one employee to punch for another, quick, and the device keeps working when the internet is down.</li>
<li><b>Watch out:</b> you need a device at every location. Queues build up at shift change. Fingerprints fail more often for workers with worn or dirty hands (construction, manufacturing, kitchens). The device needs power and upkeep.</li>
</ul>
<h3>Face recognition</h3>
<p>Either a dedicated face device, a tablet at the entrance running in kiosk mode, or a selfie from the employee's own phone.</p>
<ul>
<li><b>Good:</b> contactless, works with gloves and dusty hands, and the tablet or phone version needs no special hardware.</li>
<li><b>Watch out:</b> poor lighting, helmets and masks reduce accuracy. Phone-based face attendance needs a liveness check, or someone can hold up a photo.</li>
</ul>
<h3>GPS on the mobile app</h3>
<p>Employees mark attendance from their phone. The app records the location and checks whether it is inside an allowed area (a geofence) around the office or site.</p>
<ul>
<li><b>Good:</b> no hardware, works for field staff and for any number of sites.</li>
<li><b>Watch out:</b> needs a smartphone and mobile data. GPS can be off by tens of metres indoors, so geofences should not be too tight. Fake-location apps exist, so pair GPS with a selfie and review punches made outside the allowed area.</li>
</ul>

<h2>Side-by-side comparison</h2>
<div class="g-table"><table>
<tr><th></th><th>Fingerprint device</th><th>Face recognition</th><th>GPS app</th></tr>
<tr><td>Hardware</td><td>Device per site</td><td>Device, tablet or phone</td><td>Employee's phone</td></tr>
<tr><td>Upfront cost</td><td>Medium</td><td>Low (phone or tablet) to medium (device)</td><td>None</td></tr>
<tr><td>Stops proxy punching</td><td>Strong</td><td>Strong, with a liveness check</td><td>Medium; stronger with a selfie</td></tr>
<tr><td>Field staff</td><td>No</td><td>Yes, on the phone app</td><td>Yes</td></tr>
<tr><td>Works offline</td><td>Yes, syncs later</td><td>Device yes; app usually needs data</td><td>Usually needs data</td></tr>
<tr><td>Contact</td><td>Touch</td><td>Contactless</td><td>Contactless</td></tr>
<tr><td>Best for</td><td>Factories and offices with fixed shifts at one site</td><td>Shops, clinics, schools, sites where hands are dirty</td><td>Sales, delivery, service technicians, many branches</td></tr>
</table></div>

<h2>Which one fits your business</h2>
<ul>
<li><b>One office or factory with fixed shifts:</b> a fingerprint or face device at the gate. If you already own fingerprint devices, keep them and sync them to your software instead of replacing them.</li>
<li><b>Retail chain, clinics or schools with several branches:</b> face recognition on a tablet at each branch, or GPS plus selfie on staff phones. Both avoid buying a device for every branch.</li>
<li><b>Field sales, delivery and service teams:</b> GPS with a geofence around each customer site. Add live location tracking only if you really need route data, because it uses more battery and needs clearer consent.</li>
<li><b>Mixed teams:</b> most businesses end up combining methods: office staff on a device, field staff on the app. What matters is that every punch lands in one attendance register that feeds payroll.</li>
</ul>

<h2>Privacy and consent</h2>
<p>Fingerprints, face images and location are personal data under the Digital Personal Data Protection Act, 2023. The DPDP Rules were notified in November 2025, and most obligations are being phased in over about 18 months. Practical steps to take now:</p>
<ol>
<li>Tell employees in writing what you collect, why, and how long you keep it.</li>
<li>Collect only what attendance needs. For GPS, record location at punch time or during working hours only.</li>
<li>Limit who in the company can see biometric and location data.</li>
<li>Delete the data when an employee leaves and it is no longer needed.</li>
</ol>

<h2>Costs to check before you buy</h2>
<ul>
<li>Price per device, annual maintenance, and what happens when a device fails.</li>
<li>Whether the software charges extra for device sync, face recognition or GPS.</li>
<li>Internet at each site, so devices can sync.</li>
<li>Time your HR team spends fixing missed punches. A good regularisation request and approval flow saves hours every month.</li>
</ul>
<p>For the software side of the cost, see our <a href="attendance-payroll-software-price-india.html">attendance and payroll software price guide</a>.</p>

<h2>How Nest HR supports all three</h2>
<p>With <a href="{PRODUCT}">Nest HR</a>, employees can mark attendance on their phones with GPS or face recognition, and existing fingerprint devices can be synced. All punches go into one attendance register with leave, shifts and regularisation requests, and payroll is calculated from it. It is free for up to 10 employees.</p>

<h2>Frequently asked questions</h2>
<h3>Is face recognition attendance accurate?</h3>
<p>Yes, in good lighting with a decent camera. Accuracy drops with helmets, masks and backlighting, so place the tablet or device facing away from windows.</p>
<h3>Can GPS attendance be faked?</h3>
<p>It can, with fake-location apps, if nothing else is checked. A selfie at punch time and a review of punches outside the geofence make it much harder.</p>
<h3>Do I need to buy a device?</h3>
<p>No. A phone-based method (GPS or face) works without any hardware. Devices make sense at a single busy entrance where many people punch at the same time.</p>
''',
},
{
'slug': 'attendance-payroll-software-price-india',
'title': 'Attendance & Payroll Software Price in India (2026)',
'h1': 'Attendance & Payroll Software Price in India (2026)',
'desc': 'How attendance and payroll software is priced in India: per-employee, slab, module and one-time licence models, hidden costs, and questions to ask vendors.',
'sub': 'The pricing models you will see, the costs that are not on the pricing page, and how to compare quotes. Updated 14 December 2026.',
'date': '2026-12-14',
'body': f'''
<p>Quotes for attendance and payroll software in India can differ several times over for the same team size. The gap is not only the rate: vendors charge in different ways, bundle different modules, and leave different costs off the pricing page. This guide explains the pricing models, shows how to turn any quote into a yearly cost, and lists the questions to ask before you sign.</p>

<h2>The four pricing models</h2>
<h3>1. Per employee per month</h3>
<p>The most common model for cloud software. Yearly cost = employees × monthly rate × 12. It grows with your headcount. Check for minimum billing (for example "minimum 25 employees") and whether you must pay a year in advance.</p>
<h3>2. Flat slabs by team size</h3>
<p>A fixed yearly price for a range of employees, such as "up to 25". Easy to budget. Check what you pay when you cross into the next slab in the middle of the year.</p>
<h3>3. Base plan plus modules</h3>
<p>A low base price for attendance, with paid add-ons for payroll, leave, GPS tracking, face recognition or expenses. Compare the total for the modules you will actually use, not the base price.</p>
<h3>4. One-time licence</h3>
<p>Usually desktop or on-premise software. You pay once, then a yearly maintenance fee. You run the server or PC yourself, and updates for new statutory rules (such as the labour codes that came into force in November 2025) may cost extra.</p>

<h2>Turning quotes into a yearly cost</h2>
<p>An example for a 25-employee business. The rates below are <b>illustrative only</b>, not quotes from any vendor. Plug in the real numbers from the quotes you receive.</p>
<div class="g-table"><table>
<tr><th>Model</th><th>Example rate</th><th class="n">Year 1 (before GST)</th></tr>
<tr><td>Per employee per month</td><td>₹60 per employee per month</td><td class="n">25 × 60 × 12 = ₹18,000</td></tr>
<tr><td>Base plus modules</td><td>₹40 base + ₹30 payroll add-on, per employee per month</td><td class="n">25 × 70 × 12 = ₹21,000</td></tr>
<tr><td>One-time licence</td><td>₹30,000 licence, then 20% maintenance a year</td><td class="n">₹30,000, then ₹6,000 a year</td></tr>
<tr><td>Flat slab</td><td>Fixed price for up to 25 employees</td><td class="n">The slab price</td></tr>
</table></div>
<p>Always compare over two or three years, and at the team size you expect next year, not just today.</p>

<h2>Costs that are not on the pricing page</h2>
<ul>
<li><b>Hardware:</b> fingerprint or face devices for each site, if you use them. See <a href="biometric-vs-face-vs-gps-attendance.html">biometric vs face vs GPS attendance</a>.</li>
<li><b>Setup:</b> onboarding fees, data migration from Excel or old software, and training.</li>
<li><b>Messages:</b> some vendors charge per SMS or WhatsApp message for payslips and alerts.</li>
<li><b>Tracking:</b> GPS and live tracking are often paid add-ons.</li>
<li><b>Statutory updates:</b> changes to PF, ESI, TDS or labour code rules, especially on licensed software.</li>
<li><b>Support:</b> email-only support versus phone or WhatsApp, and how quickly they respond on payroll day.</li>
<li><b>GST:</b> 18% on top of software and services.</li>
</ul>

<h2>Questions to ask every vendor</h2>
<ol>
<li>What is the total yearly price for my team size, with every module I need, including GST?</li>
<li>Is there a minimum number of employees or a minimum bill?</li>
<li>What happens to the price when we add employees mid-year?</li>
<li>Are GPS, face recognition and device sync included or extra?</li>
<li>Does payroll calculate PF, ESI, professional tax and TDS, and who updates it when rules change?</li>
<li>Are WhatsApp or SMS messages included, or charged per message?</li>
<li>Is there a setup or migration fee?</li>
<li>Can we export all our data if we leave?</li>
</ol>

<h2>Is free software enough?</h2>
<p>For a team under about 10 people, often yes. Free plans usually limit the number of employees or leave out payroll. Once you need payroll with PF and ESI, or more than one branch, a paid plan usually costs less than the hours spent fixing spreadsheets. Our <a href="pf-esi-calculation-guide.html">PF and ESI calculation guide</a> shows the working that payroll software automates.</p>

<h2>What Nest HR costs</h2>
<p><a href="{PRODUCT}">Nest HR</a> uses simple yearly slabs with every feature included:</p>
<ul>
<li>Up to 10 employees: free</li>
<li>11 to 25 employees: ₹8,500 a year</li>
<li>26 to 50 employees: ₹15,500 a year</li>
<li>Larger teams: see the calculator on the <a href="{PRODUCT}">Nest HR page</a> or ask for a quote</li>
</ul>
<p>Prices exclude 18% GST. GPS, face recognition, payroll and WhatsApp payslips are part of the plan, not add-ons.</p>

<h2>Frequently asked questions</h2>
<h3>Is GST charged on attendance software?</h3>
<p>Yes, software subscriptions in India attract 18% GST. If you are GST-registered you can usually claim it back as input tax credit.</p>
<h3>Monthly or yearly billing: which is cheaper?</h3>
<p>Yearly billing is usually cheaper per month, but you pay upfront. If your team size is changing fast, check how mid-year additions are charged.</p>
<h3>Do I need to buy a biometric device?</h3>
<p>No. Phone-based GPS or face attendance works without hardware. Devices help at a single busy entrance.</p>
''',
},
]
