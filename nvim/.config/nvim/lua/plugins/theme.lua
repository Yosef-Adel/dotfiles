return {
	"catppuccin/nvim",
	name = "catppuccin",
	lazy = false,
	priority = 1000,
	config = function()
		require("catppuccin").setup({
			flavour = "mocha",
			transparent_background = true,
			term_colors = true,
			styles = {
				comments = { "italic" },
				keywords = { "italic" },
			},
			integrations = {
				alpha = true,
				blink_cmp = true,
				gitsigns = true,
				harpoon = true,
				indent_blankline = { enabled = true },
				lsp_trouble = true,
				mason = true,
				native_lsp = { enabled = true },
				noice = true,
				notify = true,
				nvimtree = true,
				telescope = { enabled = true },
				treesitter = true,
				ufo = true,
				which_key = true,
			},
			custom_highlights = function(colors)
				return {
					-- Quickfix list window
					QuickFixLine = { bg = colors.surface0, fg = colors.mauve, style = { "bold" } },
					qfFileName = { fg = colors.blue },
					qfLineNr = { fg = colors.peach },
					qfSeparator = { fg = colors.overlay0 },
					-- nvim-bqf preview and fuzzy filter
					BqfPreviewFloat = { bg = colors.mantle },
					BqfPreviewBorder = { fg = colors.lavender, bg = colors.mantle },
					BqfPreviewTitle = { fg = colors.mauve, bg = colors.mantle, style = { "bold" } },
					BqfPreviewThumb = { bg = colors.surface2 },
					BqfPreviewSbar = { bg = colors.surface0 },
					BqfPreviewCursor = { bg = colors.surface1 },
					BqfPreviewCursorLine = { bg = colors.surface0 },
					BqfPreviewRange = { bg = colors.surface1 },
					BqfPreviewBufLabel = { fg = colors.overlay1, bg = colors.mantle },
					BqfSign = { fg = colors.pink },
				}
			end,
		})
		vim.cmd.colorscheme("catppuccin")
	end,
}
