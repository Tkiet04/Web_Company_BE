import { BaseResponse } from "./base";

export interface MenuItem {
  title: string;
  url: string;
  items?: MenuItem[];
}
export type FunctionMenuResponse = BaseResponse<MenuItem[]>;
