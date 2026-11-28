import { NextRequest,NextResponse } from "next/server";

export async function POST(request:NextRequest) {
  const payment = request.headers.get("x-x402-payment");
  if (!payment) {
    return NextResponse.json({
      error:"Payment Required",
      paymentRequirements:{network:"solana:devnet",asset:"USDC",amount:"0.1",mode:"simulated"}
    },{status:402});
  }
  return NextResponse.json({
    verified:false,
    demo:true,
    message:"Simulation mode: no payment facilitator is configured. This payment is not verified on-chain."
  });
}
