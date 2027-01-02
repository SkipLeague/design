import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ProfileMenu, type ProfileMenuProps } from "../src/ProfileMenu.js";
import { arrangeApps, platformAppOrder, type AppOrderStore } from "../src/appOrder.js";
import type { AppLink } from "../src/apps.js";
import { clearAccessToken, setAccessToken } from "../src/session.js";

const APPS: AppLink[] = [
  { slug: "skipracquetball", name: "SkipRacquetball", url: "https://racquetball.example.com", status: "live" },
  { slug: "skiplists", name: "SkipLists", url: "https://lists.example.com", status: "early_access" },
  { slug: "skiptrips", name: "SkipTrips", url: "https://trips.example.com", status: "baking" },
  { slug: "skipgifts", name: "SkipGifts", url: "https://gifts.example.com", status: "baking" },
  { slug: "skipflow", name: "SkipFlow", url: "https://flow.example.com", status: "in_development" },
];
const DEFAULT = APPS.map((a) => a.slug);

// Each test is a different person, so an order one test saves cannot show in another.
let person = 0;
let user = { displayName: "", email: "" };
beforeEach(() => {
  person += 1;
  user = { displayName: "Zeus Bolton", email: `zeus.${person}@example.com` };
});

function fakeStore(over: Partial<AppOrderStore> = {}) {
  return {
    available: () => true,
    save: vi.fn(async (slugs: string[] | null) => slugs ?? DEFAULT),
    loadDefault: vi.fn(async () => DEFAULT),
    ...over,
  };
}

function menu(store: AppOrderStore | null, props: Partial<ProfileMenuProps> = {}) {
  return <ProfileMenu user={user} currentSlug="skiptrips" apps={APPS} onSignOut={() => {}} appOrder={store} {...props} />;
}

const open = () => userEvent.click(screen.getByRole("button", { name: "Account" }));
const startEdit = async () => userEvent.click(screen.getByRole("menuitem", { name: "Edit app order" }));
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const tile = (name: RegExp) => within(screen.getByRole("list", { name: "Your apps" })).getByRole("button", { name });
const shown = () => {
  const root = screen.queryByRole("menu") ?? screen.getByRole("list", { name: "Your apps" });
  return (root.textContent!.match(/Skip(Racquetball|Lists|Trips|Gifts|Flow)/g) ?? []).map((n) => n.toLowerCase());
};
const moved = (slug: string, to: number) => {
  const rest = DEFAULT.filter((s) => s !== slug);
  rest.splice(to, 0, slug);
  return rest;
};
/** Pick up an app and press keys; jsdom has no layout, so drags are covered by the pure helpers and a browser. */
async function keys(name: RegExp, sequence: string) {
  tile(name).focus();
  await userEvent.keyboard(sequence);
}

describe("app switcher, normal mode", () => {
  it("lays the apps out in two columns sized by their own content", async () => {
    render(menu(null));
    await open();
    const grid = screen.getByRole("menuitem", { name: /SkipLists/ }).parentElement!;
    expect(grid).toHaveStyle({ display: "grid", gridTemplateColumns: "auto auto" });
    expect(shown()).toEqual(DEFAULT);
  });

  it("offers Edit only when an order can be saved and there is something to rearrange", async () => {
    const edit = () => screen.queryByRole("menuitem", { name: "Edit app order" });
    const { rerender } = render(menu(fakeStore()));
    await open();
    expect(edit()).toBeVisible();
    rerender(menu(null));
    expect(edit()).toBeNull();
    rerender(menu(fakeStore({ available: () => false })));
    expect(edit()).toBeNull();
    rerender(menu(fakeStore(), { apps: APPS.slice(0, 1) }));
    expect(edit()).toBeNull();
  });
});

describe("app switcher, edit mode", () => {
  it("has no app links, keeps every dot, and keeps the account actions", async () => {
    render(menu(fakeStore()));
    await open();
    await startEdit();
    const list = screen.getByRole("list", { name: "Your apps" });
    expect(within(list).queryAllByRole("link")).toHaveLength(0);
    expect(list.querySelectorAll("a")).toHaveLength(0);
    expect(within(list).getAllByTitle(/Early Access|Baking|In Development/)).toHaveLength(4);
    expect(tile(/SkipTrips, Baking/)).toBeVisible();
    expect(screen.getByText("Drag apps to rearrange.")).toBeVisible();
    expect(screen.getByRole("link", { name: /Manage account/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Sign out/ })).toBeVisible();
  });

  it("moves an app with the keyboard, by row and by column, and says where it is", async () => {
    render(menu(fakeStore()));
    await open();
    await startEdit();
    expect(tile(/SkipRacquetball/)).toHaveFocus();
    await keys(/SkipRacquetball/, " ");
    expect(tile(/SkipRacquetball/)).toHaveAttribute("aria-pressed", "true");
    await userEvent.keyboard("{ArrowDown}");
    expect(shown()).toEqual(moved("skipracquetball", 2));
    expect(screen.getByRole("status")).toHaveTextContent("SkipRacquetball, position 3 of 5.");
    await userEvent.keyboard("{ArrowRight}");
    expect(shown()).toEqual(moved("skipracquetball", 3));
    // Below is the gap in a short last row: the last app is the nearest place.
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(shown()).toEqual(moved("skipracquetball", 4));
    await userEvent.keyboard(" ");
    expect(tile(/SkipRacquetball/)).toHaveAttribute("aria-pressed", "false");
    expect(tile(/SkipRacquetball/)).toHaveFocus();
  });

  it("only moves focus when no app is picked up", async () => {
    render(menu(fakeStore()));
    await open();
    await startEdit();
    await keys(/SkipRacquetball/, "{ArrowDown}");
    expect(tile(/SkipTrips/)).toHaveFocus();
    expect(shown()).toEqual(DEFAULT);
  });

  it("saves on Done and shows the new order without a reload", async () => {
    const store = fakeStore();
    render(menu(store));
    await open();
    await startEdit();
    await keys(/SkipFlow/, " {Home} ");
    await click("Done");
    expect(store.save).toHaveBeenCalledExactlyOnceWith(moved("skipflow", 0));
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    expect(shown()).toEqual(moved("skipflow", 0));
  });

  it("does not call the platform when nothing changed", async () => {
    const store = fakeStore();
    render(menu(store));
    await open();
    await startEdit();
    await click("Done");
    expect(screen.getByRole("menu")).toBeVisible();
    expect(store.save).not.toHaveBeenCalled();
  });

  it("discards on Cancel, and on Escape one step at a time", async () => {
    const store = fakeStore();
    render(menu(store));
    await open();
    await startEdit();
    await keys(/SkipFlow/, " {Home} ");
    await click("Cancel");
    expect(shown()).toEqual(DEFAULT);

    await startEdit();
    await keys(/SkipFlow/, " {Home}{Escape}");
    expect(shown()).toEqual(DEFAULT);
    expect(screen.getByRole("dialog", { name: "Rearrange apps" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("menu")).toBeVisible();
    expect(screen.getByRole("menuitem", { name: "Edit app order" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(store.save).not.toHaveBeenCalled();
  });

  it("keeps unsaved changes through an outside click, and closes when there are none", async () => {
    render(menu(fakeStore()));
    await open();
    await startEdit();
    await keys(/SkipFlow/, " {Home} ");
    fireEvent.mouseDown(document.body);
    expect(shown()).toEqual(moved("skipflow", 0));
    await click("Cancel");
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("keeps the arrangement and says so when saving fails", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(moved("skipflow", 0));
    render(menu(fakeStore({ save })));
    await open();
    await startEdit();
    await keys(/SkipFlow/, " {Home} ");
    await click("Done");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your order was not saved. Try again.");
    expect(shown()).toEqual(moved("skipflow", 0));
    await click("Done");
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
  });

  it("resets only on Done, and clears the saved order rather than saving today's default", async () => {
    const store = fakeStore();
    const mine = arrangeApps(APPS, [...DEFAULT].reverse());
    render(menu(store, { apps: mine }));
    await open();
    await startEdit();
    await click("Reset to default order");
    await waitFor(() => expect(shown()).toEqual(DEFAULT));
    await click("Cancel");
    expect(shown()).toEqual([...DEFAULT].reverse());
    expect(store.save).not.toHaveBeenCalled();

    await startEdit();
    await click("Reset to default order");
    await waitFor(() => expect(shown()).toEqual(DEFAULT));
    await click("Done");
    expect(store.save).toHaveBeenCalledExactlyOnceWith(null);
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
    expect(shown()).toEqual(DEFAULT);
  });

  it("saves the arrangement, not a reset, when an app is moved after Reset", async () => {
    const store = fakeStore();
    render(menu(store));
    await open();
    await startEdit();
    await click("Reset to default order");
    await waitFor(() => expect(store.loadDefault).toHaveBeenCalled());
    await keys(/SkipFlow/, " {Home} ");
    await click("Done");
    expect(store.save).toHaveBeenCalledExactlyOnceWith(moved("skipflow", 0));
  });

  it("starts in normal mode again after the menu is closed while editing", async () => {
    render(menu(fakeStore()));
    await open();
    await startEdit();
    await open();
    await open();
    expect(screen.getByRole("menu")).toBeVisible();
  });
});

describe("an order saved on this page", () => {
  async function saveFlowFirst() {
    await open();
    await startEdit();
    await keys(/SkipFlow/, " {Home} ");
    await click("Done");
    await waitFor(() => expect(screen.getByRole("menu")).toBeVisible());
  }

  it("survives a remount, yields to newer data from the host, and is never shown to someone else", async () => {
    const first = render(menu(fakeStore()));
    await saveFlowFirst();
    first.unmount();

    const { rerender } = render(menu(fakeStore()));
    await open();
    expect(shown()).toEqual(moved("skipflow", 0));
    rerender(menu(fakeStore(), { user: { displayName: "Athena", email: "athena@example.com" } }));
    expect(shown()).toEqual(DEFAULT);
    const newer = [...DEFAULT].reverse();
    rerender(menu(fakeStore(), { apps: arrangeApps(APPS, newer) }));
    expect(shown()).toEqual(newer);
  });

  it("is forgotten once the host sends it, so going back to the old order elsewhere is not overridden", async () => {
    const { rerender } = render(menu(fakeStore()));
    await saveFlowFirst();
    rerender(menu(fakeStore(), { apps: arrangeApps(APPS, moved("skipflow", 0)) }));
    expect(shown()).toEqual(moved("skipflow", 0));
    // Another device put the default order back, and the host picked that up.
    rerender(menu(fakeStore()));
    expect(shown()).toEqual(DEFAULT);
  });
});

describe("arrangeApps", () => {
  it("never adds or drops an app, and puts unplaced ones last in their given order", () => {
    const out = arrangeApps(APPS, ["skipflow", "skipsecret", "skiptrips"]).map((a) => a.slug);
    expect(out).toEqual(["skipflow", "skiptrips", "skipracquetball", "skiplists", "skipgifts"]);
  });
});

describe("platformAppOrder", () => {
  const body = { app_slugs: ["b", "a"], default_app_slugs: ["a", "b"], customized: true };
  const reply = (status: number, json: unknown = body) => new Response(JSON.stringify(json), { status });
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    act(() => clearAccessToken());
  });

  it("is unavailable without a session token", () => {
    expect(platformAppOrder.available()).toBe(false);
    setAccessToken("t1");
    expect(platformAppOrder.available()).toBe(true);
  });

  it("saves to the platform as the signed-in person", async () => {
    setAccessToken("t1");
    fetchMock.mockResolvedValue(reply(200));
    expect(await platformAppOrder.save(["b", "a"])).toEqual(["b", "a"]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://skipleague.com/me/app-order");
    expect(init).toMatchObject({ method: "PUT", body: '{"app_slugs":["b","a"]}', headers: { Authorization: "Bearer t1" } });
  });

  it("renews an expired session once and tries again", async () => {
    setAccessToken("old");
    fetchMock
      .mockResolvedValueOnce(reply(401))
      .mockResolvedValueOnce(reply(200, { access_token: "new" }))
      .mockResolvedValueOnce(reply(200));
    expect(await platformAppOrder.loadDefault()).toEqual(["a", "b"]);
    expect(fetchMock.mock.calls[2][1]).toMatchObject({ headers: { Authorization: "Bearer new" } });
  });

  it("rejects when the platform refuses", async () => {
    setAccessToken("t1");
    fetchMock.mockResolvedValue(reply(500));
    await expect(platformAppOrder.save(null)).rejects.toThrow("500");
  });
});
