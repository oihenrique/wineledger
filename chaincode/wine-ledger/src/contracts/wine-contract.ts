import {
  Context,
  Contract,
  Info,
  Returns,
  Transaction,
} from "fabric-contract-api";
import { Wine } from "../models/wine";
import { WineStatus } from "../shared/enums";

@Info({
  title: "WineContract",
  description: "Smart contract para rastreabilidade de vinhos no WineLedger",
})
export class WineContract extends Contract {
  constructor() {
    super("WineContract");
  }

  @Transaction()
  public async createWine(
    ctx: Context,
    id: string,
    winery: string,
    label: string,
    vintage: string,
    grape: string,
    region: string,
    currentOwner: string,
  ): Promise<void> {
    const exists = await this.wineExists(ctx, id);

    if (exists) {
      throw new Error(`Wine with ID ${id} already exists`);
    }

    const parsedVintage = Number(vintage);

    if (!Number.isInteger(parsedVintage)) {
      throw new Error(`Invalid vintage: ${vintage}`);
    }

    const timestamp = this.getTransactionTimestamp(ctx);

    const wine: Wine = {
      docType: "wine",
      id,
      winery,
      label,
      vintage: parsedVintage,
      grape,
      region,
      currentOwner,
      status: WineStatus.PRODUCED,
      createdAt: timestamp,
      lastUpdatedAt: timestamp,
    };

    await ctx.stub.putState(wine.id, Buffer.from(JSON.stringify(wine)));
  }

  @Transaction(false)
  @Returns("Wine")
  public async readWine(ctx: Context, id: string): Promise<Wine> {
    const wineBuffer = await ctx.stub.getState(id);

    if (!wineBuffer || wineBuffer.length === 0) {
      throw new Error(`Wine with ID ${id} does not exist`);
    }

    return JSON.parse(wineBuffer.toString()) as Wine;
  }

  @Transaction()
  public async transferWine(
    ctx: Context,
    id: string,
    newOwner: string,
  ): Promise<void> {
    const wine = await this.readWine(ctx, id);

    if (wine.status === WineStatus.CONSUMED) {
      throw new Error(
        `Wine with ID ${id} has already been consumed and cannot be transferred`,
      );
    }

    wine.currentOwner = newOwner;
    wine.status = WineStatus.IN_TRANSIT;
    wine.lastUpdatedAt = this.getTransactionTimestamp(ctx);

    await ctx.stub.putState(id, Buffer.from(JSON.stringify(wine)));
  }

  @Transaction()
  public async updateWineStatus(
    ctx: Context,
    id: string,
    status: string,
  ): Promise<void> {
    const wine = await this.readWine(ctx, id);

    if (!Object.values(WineStatus).includes(status as WineStatus)) {
      throw new Error(`Invalid wine status: ${status}`);
    }

    wine.status = status as WineStatus;
    wine.lastUpdatedAt = this.getTransactionTimestamp(ctx);

    await ctx.stub.putState(id, Buffer.from(JSON.stringify(wine)));
  }

  @Transaction(false)
  @Returns("boolean")
  public async wineExists(ctx: Context, id: string): Promise<boolean> {
    const wineBuffer = await ctx.stub.getState(id);
    return !!wineBuffer && wineBuffer.length > 0;
  }

  private getTransactionTimestamp(ctx: Context): string {
    const timestamp = ctx.stub.getTxTimestamp();

    const milliseconds =
      timestamp.seconds.toNumber() * 1000 +
      Math.floor(timestamp.nanos / 1_000_000);

    return new Date(milliseconds).toISOString();
  }
}
