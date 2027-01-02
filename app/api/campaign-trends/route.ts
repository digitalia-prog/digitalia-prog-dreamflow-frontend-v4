import {NextResponse} from "next/server";
// Retired: never return estimated or simulated trend numbers as measured data.
export async function POST(){return NextResponse.json({error:"Le module de tendances est désactivé. Utilisez Creative Lab et des données publicitaires importées.",code:"MODULE_RETIRED"},{status:410});}
