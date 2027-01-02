---
title: Flake Crutch
emoji: 🩼
tagline: Put hurt players on a crutch or in a wheelchair for a set time
labels: FiveM, ESX, QBCore, Qbox, Standalone
card: Crutches and wheelchairs for hurt players, with a timer, job check and items.
---

## Overview

Flake Crutch lets medics put a player on a crutch or in a wheelchair for a number of minutes. The player gets up again when the time is over or when a medic takes it away.

It works alone. If `flake_ambulance` is running, both scripts work together by themselves.

### Features

- **Crutch** — Players walk with it and cannot run or jump.
- **Fits every player** — The crutch comes in five lengths and the script picks the right one.
- **Wheelchair** — Players roll it themselves and can get into a car as a passenger.
- **Time that stops** — The time stops when a player leaves and goes on when they return.
- **Timer** — A small display shows how much time is left.
- **No weapons** — Players cannot use weapons while they have one.
- **Job and item check** — Choose who can give them and whether it costs an item.
- **Admins** — Admins can give them to anyone on the server without a job or item.

### Requirements

| Dependency | Purpose | Required |
|---|---|---|
| ox_lib | Callbacks and helpers | Yes |
| OneSync | Synced objects and players | Yes |
| ESX, QBCore or Qbox | Jobs and characters. Also runs standalone | No |
| flake_ambulance | Crutches in the EMS menu, pharmacy, treatment and tablet | No |

## Installation

### Step 1 — Drop the Resource

Remove your old crutch script, then put `flake_crutch` in your `resources` folder.

### Step 2 — Add the Items

| Your inventory | File | Where it goes |
|---|---|---|
| ox_inventory | `install/items_ox.txt` | Inside the list in `ox_inventory/data/items.lua` |
| Inventories that use the QBCore item list | `install/items_qb.txt` | Inside the list in `qb-core/shared/items.lua` |
| ESX without ox_inventory | `install/items_esx.sql` | Run it on your database |

Copy the pictures from `install/images` into the image folder of your inventory. For ox_inventory that is `web/images`.

### Step 3 — Edit server.cfg

Start it after your framework and your inventory. The order with `flake_ambulance` does not matter.

```cfg server.cfg
ensure ox_lib
ensure flake_crutch

add_ace group.admin flake_crutch.admin allow
```

Without a framework, also choose who can give them:

```cfg server.cfg
add_ace group.medic flake_crutch.use allow
```

### Step 4 — Choose the Jobs

Set the jobs that can give crutches and wheelchairs in `Config.Jobs`, then restart the resource.

### File Structure

```tree
flake_crutch/
├── client/
├── html/
├── install/
│   ├── images/  -- item pictures
│   ├── items_esx.sql
│   ├── items_ox.txt
│   └── items_qb.txt
├── locales/
│   └── en.json  -- all texts
├── server/
│   ├── bridge.lua  -- framework and inventory
│   └── main.lua
├── shared/
├── stream/  -- models
├── config.lua  -- all settings
├── fxmanifest.lua
└── README.md
```

## Configuration

All settings are in `config.lua`. Restart the resource after a change.

### Basics

| Option | Default | Description |
|---|---|---|
| `Config.Locale` | `'en'` | File name in `locales` |
| `Config.Framework` | `'auto'` | `auto`, `esx`, `qb`, `qbox` or `standalone` |
| `Config.Inventory` | `'auto'` | `ox_inventory`, `qb-inventory`, `ps-inventory`, `lj-inventory`, `qs-inventory`, `codem-inventory`, `origen_inventory`, `tgiann-inventory`, `core_inventory` or `framework` |
| `Config.Notify` | `'flake'` | `flake` or `ox_lib` |

### Who Can Give Them

| Option | Default | Description |
|---|---|---|
| `Config.NeedJob` | `true` | `false` lets everyone give them |
| `Config.Jobs` | `{ 'ambulance', 'police' }` | Jobs that can give them |
| `Config.NeedDuty` | `true` | Only on duty, on frameworks that have a duty |
| `Config.SelfUse` | `false` | Players can also give one to themselves |
| `Config.Distance` | `5.0` | Meters between the two players |
| `Config.Command` | `'crutch'` | Opens the window without an item. `false` is off |
| `Config.AdminFree` | `true` | Admins need no job and no item |
| `Config.AdminGroups` | `admin`, `superadmin`, `god` | ESX and QBCore groups that count as admin |

### Items and Time

| Option | Default | Description |
|---|---|---|
| `Config.NeedItem` | `true` | One item is used every time |
| `Config.Items.crutch` | `{ 'crutch' }` | Items that count as a crutch |
| `Config.Items.wheelchair` | `{ 'wheelchair', 'ems_wheelchair' }` | Items that count as a wheelchair. The first one you have is used |
| `Config.ItemBack` | `true` | Taking it away early gives the item back |
| `Config.Minutes.crutch` | `default = 10, max = 60` | Start value and highest time in the window |
| `Config.Minutes.wheelchair` | `default = 10, max = 60` | Start value and highest time in the window |
| `Config.ShowTime` | `true` | Shows the timer to the player |
| `Config.EndOnDeath` | both `true` | Dying ends the crutch or wheelchair |

### While Using Them

| Option | Default | Description |
|---|---|---|
| `Config.NoWeapons` | both `true` | Blocks weapons |
| `Config.Walk` | `'move_lester_caneup'` | Walking style on the crutch |
| `Config.Chair.speed` | `2.2` | Speed of the wheelchair |
| `Config.Chair.reverse` | `1.0` | Speed backward |
| `Config.Chair.turn` | `80.0` | How fast it turns |
| `Config.Chair.hip` | `vec3(0.0, -0.07, 0.675)` | Where the player sits. The last number is the height |
| `Config.Chair.drive` | `false` | Players can also drive a car during their wheelchair time |

### Language

Copy `locales/en.json`, translate it and set `Config.Locale` to the new file name.

## Usage

### Giving One

1. Stand next to the player.
2. Use the item or type `/crutch`.
3. Choose the player. The closest one is already selected.
4. Choose crutch or wheelchair and the time, then press **Give**.

Use the same window to take it away again.

### Using the Wheelchair

| Key | What it does |
|---|---|
| W and S | Roll forward and backward |
| A and D | Turn |
| F | Get into a car next to you |

### Together With Flake Ambulance

Nothing to set up. These parts turn on by themselves:

- The EMS menu gets a crutch button.
- After a broken leg is treated, the medic is asked to give a crutch.
- The hospital pharmacy sells crutches.
- Crutches and wheelchairs show up in the patient's file.
- The `ems_wheelchair` item also works here.

Change this in `Config.Crutches` in the `flake_ambulance` config.

## Items

| Item | Label | What it is for |
|---|---|---|
| `crutch` | Crutch | Opens the window to give a crutch |
| `wheelchair` | Wheelchair | Opens the window to give a wheelchair |

## Commands

| Command | Who | What it does |
|---|---|---|
| `/crutch` | Allowed jobs and admins | Opens the window to give or take away a crutch or wheelchair |

You can rename it or turn it off with `Config.Command`.

## Events

Both are server events for your own scripts.

| Event | Parameters | When |
|---|---|---|
| `flake_crutch:given` | `src`, `kind`, `minutes`, `by` | A player gets one. `by` is the medic, or `nil` from an export |
| `flake_crutch:ended` | `src`, `kind` | The time is over or it was taken away |

```lua server.lua
AddEventHandler('flake_crutch:given', function(src, kind, minutes, by)
    print(('%s got a %s for %s minutes'):format(GetPlayerName(src), kind, minutes))
end)
```

## Exports

### Server

| Export | Returns |
|---|---|
| `GiveCrutch(src, minutes)` | `true` when it worked |
| `GiveWheelchair(src, minutes)` | `true` when it worked |
| `Remove(src)` | `true` when the player had one |
| `GetAid(src)` | `'crutch'`, `'wheelchair'` or `nil`, and the seconds left |

```lua server.lua
exports.flake_crutch:GiveCrutch(src, 10)

local kind, seconds = exports.flake_crutch:GetAid(src)
```

### Client

The client exports follow the same rules as the window, so job, distance and item are checked.

| Export | What it does |
|---|---|
| `OpenCrutchMenu(id)` | Opens the window for a crutch. `id` is optional |
| `OpenChairMenu(id)` | Opens the window for a wheelchair. `id` is optional |
| `SetCrutchTime(id, minutes)` | Gives a crutch |
| `SetChairTime(id, minutes)` | Gives a wheelchair |
| `RemoveCrutch(id)` | Takes it away |
| `RemoveChair(id)` | Takes it away |
| `GetAid()` | Returns what you have and the seconds left |

## Troubleshooting

| Issue | Fix |
|---|---|
| "You are not allowed to do this" | Your job has to be in `Config.Jobs` and you have to be on duty. Admins need the `flake_crutch.admin` permission |
| "You need a crutch" even though you are a medic | One item is used every time. Add it to your inventory or set `Config.NeedItem` to `false` |
| "This person is too far away" | Move closer or raise `Config.Distance` |
| Using the item does nothing | Check that it is in your item list with the same name as in `Config.Items`, and that `flake_crutch` starts after your inventory |
| The item has no picture | Copy `install/images` into the image folder of your inventory |
| The player sits too high or too low in the wheelchair | Change the last number of `Config.Chair.hip` |
