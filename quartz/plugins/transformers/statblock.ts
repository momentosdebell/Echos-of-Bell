import { QuartzTransformerPlugin } from "../types"
import { visit } from "unist-util-visit"
import * as yaml from "js-yaml"

interface StatblockEntry {
  name: string
  desc: string
}

interface StatblockData {
  name?: string
  size?: string
  type?: string
  alignment?: string
  ac?: number | string
  hp?: number | string
  hit_dice?: string
  speed?: string
  stats?: number[]
  senses?: string
  languages?: string
  cr?: number | string
  traits?: StatblockEntry[]
  actions?: StatblockEntry[]
  bonus_actions?: StatblockEntry[]
  reactions?: StatblockEntry[]
  legendary_actions?: StatblockEntry[]
}

const getMod = (score: number): string => {
  const mod = Math.floor((score - 10) / 2)
  return mod >= 0 ? `+${mod}` : `${mod}`
}

const getXPAndPB = (crVal: number | string | undefined) => {
  const cr = String(crVal ?? "")
  const table: Record<string, [string, string]> = {
    "0": ["0 or 10", "+2"],
    "1/8": ["25", "+2"],
    "1/4": ["50", "+2"],
    "1/2": ["100", "+2"],
    "1": ["200", "+2"],
    "2": ["450", "+2"],
    "3": ["700", "+2"],
    "4": ["1,100", "+2"],
    "5": ["1,800", "+3"],
    "6": ["2,300", "+3"],
    "7": ["2,900", "+3"],
    "8": ["3,900", "+3"],
    "9": ["5,000", "+4"],
    "10": ["5,900", "+4"],
    "11": ["7,200", "+4"],
    "12": ["8,400", "+4"],
    "13": ["10,000", "+5"],
    "14": ["11,500", "+5"],
    "15": ["13,000", "+5"],
    "16": ["15,000", "+5"],
    "17": ["18,000", "+6"],
    "18": ["20,000", "+6"],
    "19": ["22,000", "+6"],
    "20": ["25,000", "+6"],
  }
  return table[cr] || ["", ""]
}

const renderEntries = (entries?: StatblockEntry[]) => {
  if (!entries || !entries.length) return ""
  return entries
    .map(
      (e) =>
        `<div class="sb-entry"><strong><em>${e.name}</em></strong> ${e.desc}</div>`
    )
    .join("")
}

const renderStatblockHTML = (data: StatblockData): string => {
  const subtitle = [data.size, data.type, data.alignment]
    .filter(Boolean)
    .join(", ")

  const stats = Array.isArray(data.stats) ? data.stats : []
  const abilities = ["Str", "Dex", "Con", "Int", "Wis", "Cha"]
  const statsHTML =
    stats.length === 6
      ? `<div class="sb-abilities">
          ${abilities
            .map(
              (ab, i) => `
            <div class="sb-ability">
              <div class="sb-ab-name">${ab}</div>
              <div class="sb-ab-val">${stats[i]} (${getMod(stats[i])})</div>
            </div>`
            )
            .join("")}
        </div>`
      : ""

  const [xp, pb] = getXPAndPB(data.cr)

  return `
<div class="fantasy-statblock">
  <div class="sb-bar"></div>
  <div class="sb-content">
    ${data.name ? `<h3 class="sb-name">${data.name}</h3>` : ""}
    ${subtitle ? `<div class="sb-subtitle">${subtitle}</div>` : ""}

    ${renderEntries(data.traits)}

    <hr class="sb-divider" />

    <div class="sb-props">
      ${data.ac !== undefined ? `<div><strong>Armor Class</strong> ${data.ac}</div>` : ""}
      ${data.hp !== undefined ? `<div><strong>Hit Points</strong> ${data.hp}${data.hit_dice ? ` (${data.hit_dice})` : ""}</div>` : ""}
      ${data.speed ? `<div><strong>Speed</strong> ${data.speed}</div>` : ""}
    </div>

    ${statsHTML ? `<hr class="sb-divider" />${statsHTML}` : ""}

    <hr class="sb-divider" />

    <div class="sb-props">
      ${data.senses ? `<div><strong>Senses</strong> ${data.senses}</div>` : ""}
      ${data.languages ? `<div><strong>Languages</strong> ${data.languages}</div>` : ""}
      ${
        data.cr !== undefined
          ? `<div class="sb-cr-row">
              <span><strong>Challenge</strong> ${data.cr}${xp ? ` (${xp} XP)` : ""}</span>
              ${pb ? `<span><strong>Proficiency Bonus</strong> ${pb}</span>` : ""}
            </div>`
          : ""
      }
    </div>

    ${
      data.actions?.length
        ? `<hr class="sb-divider" />
           <h4 class="sb-section-title">Actions</h4>
           ${renderEntries(data.actions)}`
        : ""
    }
    ${
      data.bonus_actions?.length
        ? `<h4 class="sb-section-title">Bonus Actions</h4>
           ${renderEntries(data.bonus_actions)}`
        : ""
    }
    ${
      data.reactions?.length
        ? `<h4 class="sb-section-title">Reactions</h4>
           ${renderEntries(data.reactions)}`
        : ""
    }
    ${
      data.legendary_actions?.length
        ? `<h4 class="sb-section-title">Legendary Actions</h4>
           ${renderEntries(data.legendary_actions)}`
        : ""
    }
  </div>
  <div class="sb-bar"></div>
</div>`
}

export const FantasyStatblock: QuartzTransformerPlugin = () => {
  return {
    name: "FantasyStatblock",
    markdownPlugins() {
      return [
        () => {
          return (tree) => {
            visit(tree, "code", (node: any, index, parent) => {
              if (node.lang !== "statblock" || !parent || index === undefined) return
              try {
                const parsed = yaml.load(node.value) as StatblockData
                if (parsed && typeof parsed === "object") {
                  parent.children[index] = {
                    type: "html",
                    value: renderStatblockHTML(parsed),
                  }
                }
              } catch (e) {
                console.warn("Kunde inte parsa statblock YAML:", e)
              }
            })
          }
        },
      ]
    },
  }
}