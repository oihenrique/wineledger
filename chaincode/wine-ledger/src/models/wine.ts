import { Object, Property } from "fabric-contract-api";
import { WineStatus } from "../shared/enums";

@Object()
export class Wine {
  @Property()
  public readonly docType: string = "wine";

  @Property()
  public id: string;

  @Property()
  public winery: string;

  @Property()
  public label: string;

  @Property()
  public vintage: number;

  @Property()
  public grape: string;

  @Property()
  public region: string;

  @Property()
  public currentOwner: string;

  @Property()
  public status: WineStatus; //  e.g: 'PRODUCED', 'IN_TRANSIT', 'RETAIL', 'CONSUMED'

  @Property()
  public createdAt: string; // use ctx.stub.getTxTimestamp() to get timestamp

  @Property()
  public lastUpdatedAt: string;
}
