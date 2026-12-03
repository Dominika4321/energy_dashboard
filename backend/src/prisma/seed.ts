import 'dotenv/config';
import { db } from './db';

const CHARGERS = [
    { name: 'Source London - Soho Square', location: 'London, Soho Square', lat: 51.5154, lon: -0.1322 },
    { name: 'BP Pulse - Victoria Station', location: 'London, Eccleston Bridge', lat: 51.4945, lon: -0.1456 },
    { name: 'Pod Point - Covent Garden', location: 'London, Shelton Street', lat: 51.5146, lon: -0.1243 },
    { name: 'UBITRICITY - Baker Street', location: 'London, Baker Street', lat: 51.5226, lon: -0.1571 },
    { name: 'GRIDSERVE - Waterloo', location: 'London, York Road', lat: 51.5032, lon: -0.1147 },
    { name: 'Source London - Fitzrovia', location: 'London, Charlotte Street', lat: 51.5194, lon: -0.1355 },
    { name: 'BP Pulse - Tower Bridge', location: 'London, Tooley Street', lat: 51.5036, lon: -0.0789 },
    { name: 'Pod Point - Kings Cross', location: 'London, Pancras Road', lat: 51.5322, lon: -0.1259 },
];

async function main() {
    const existing = await db.orm.public.Charger.first();
    if (existing) {
        console.log('Chargers already seeded.');
        return;
    }

    for (const charger of CHARGERS) {
        await db.orm.public.Charger.create(charger);
    }

    console.log(`Seeded ${CHARGERS.length} chargers.`);
}

main()
    .then(() => process.exit(0))
    .catch((err) => {
        console.error(err);
        process.exit(1);
    });