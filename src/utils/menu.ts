import { STATUS } from "../constant";
import { FunctionWithMenu } from "../types/response";
import { MenuItem } from "../types/response/menu";

type InternalMenuItem = {
  id: string;
  title: string;
  friendlyLink: string;
  status?: string;
  pid?: string;
  level?: number;
  children: InternalMenuItem[];
};

export function buildMenuTree(functions: FunctionWithMenu[]): MenuItem[] {
  const map = new Map<string, InternalMenuItem>();
  const roots: InternalMenuItem[] = [];

  for (const fn of functions) {
    map.set(fn.id, {
      id: fn.id,
      title: fn.name || "",
      friendlyLink: fn.friendlylink || "",
      status: fn.status,
      pid: fn.pid || undefined,
      level: fn.level || undefined,
      children: [],
    });
  }

  for (const fn of functions) {
    const current = map.get(fn.id);
    if (!current) continue;

    if (fn.pid && map.has(fn.pid) && fn.level !== 1 && fn.status === STATUS.ACTIVE) {
      map.get(fn.pid)!.children.push(current);
    } else if (fn.status !== STATUS.ACTIVE) {
      map.delete(fn.id);
    } else {
      roots.push(current);
    }
  }

  const stripId = (item: InternalMenuItem): MenuItem => ({
    title: item.title,
    url: item.friendlyLink,
    items: item.children.length ? item.children.map(stripId) : undefined,
  });

  return roots.map(stripId);
}
