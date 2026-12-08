# Marca da plataforma no login gerenciado (#464): tokens do `DESIGN.md` (claro e escuro) em `rrggbbaa`.
# Cada componente vai inteiro, com as chaves do exemplo da API, para não depender de mescla parcial.
locals {
  branding_colors = {
    light = {
      ground        = "f0f5f9ff"
      surface       = "ffffffff"
      raised        = "f4f6f8ff"
      border        = "dde3e8ff"
      control       = "81878eff"
      text          = "131416ff"
      muted         = "56595cff"
      faint         = "63676bff"
      primary       = "1d1f20ff"
      primary_ink   = "ffffffff"
      primary_hover = "383b3dff"
    }
    dark = {
      ground        = "0d0e0fff"
      surface       = "161718ff"
      raised        = "1e2021ff"
      border        = "2c2f31ff"
      control       = "6d7378ff"
      text          = "f2f3f4ff"
      muted         = "b4b7baff"
      faint         = "999da1ff"
      primary       = "f2f3f4ff"
      primary_ink   = "131416ff"
      primary_hover = "d4d6d8ff"
    }
  }

  branding_modes = { lightMode = local.branding_colors.light, darkMode = local.branding_colors.dark }

  branding_settings = {
    categories = {
      global = {
        # Segue o tema do navegador, como o site faz com `prefers-color-scheme`.
        colorSchemeMode = "DYNAMIC"
        pageHeader      = { enabled = false }
        pageFooter      = { enabled = false }
        spacingDensity  = "REGULAR"
      }
    }
    components = {
      pageBackground = merge(
        { image = { enabled = false } },
        { for mode, c in local.branding_modes : mode => { color = c.ground } },
      )
      form = merge(
        {
          backgroundImage = { enabled = false }
          borderRadius    = 16
          logo            = { enabled = true, formInclusion = "IN", location = "CENTER", position = "TOP" }
        },
        { for mode, c in local.branding_modes : mode => { backgroundColor = c.surface, borderColor = c.border } },
      )
      pageText = {
        for mode, c in local.branding_modes : mode => { headingColor = c.text, bodyColor = c.muted, descriptionColor = c.muted }
      }
      primaryButton = {
        for mode, c in local.branding_modes : mode => {
          defaults = { backgroundColor = c.primary, textColor = c.primary_ink }
          hover    = { backgroundColor = c.primary_hover, textColor = c.primary_ink }
          active   = { backgroundColor = c.primary_hover, textColor = c.primary_ink }
          disabled = { backgroundColor = c.raised, borderColor = c.border }
        }
      }
    }
    componentClasses = {
      buttons = { borderRadius = 6 }
      input = merge(
        { borderRadius = 6 },
        { for mode, c in local.branding_modes : mode => { defaults = { backgroundColor = c.surface, borderColor = c.control }, placeholderColor = c.faint } },
      )
      link = {
        for mode, c in local.branding_modes : mode => { defaults = { textColor = c.text }, hover = { textColor = c.primary_hover } }
      }
      focusState = { for mode, c in local.branding_modes : mode => { borderColor = c.text } }
    }
  }

  # Logo do formulário, uma por tema. O SVG é a marca do `BrandMark` (#451; "escada de custo" desde #509) com o nome.
  branding_logos = {
    LIGHT = "${path.module}/assets/logo-light.svg"
    DARK  = "${path.module}/assets/logo-dark.svg"
  }
}
