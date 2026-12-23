package main

import (
	"embed"

	"itjun-iperf3/internal/app"
)

// Resource paths remain relative to the repository root. The application
// receives the embedded data and never reads these files from the working directory.
//
//go:embed all:frontend/dist
var frontendAssets embed.FS

//go:embed build/appicon.png
var appIconPNG []byte

func embeddedResources() app.Resources {
	return app.Resources{
		Frontend: frontendAssets,
		AppIcon:  appIconPNG,
	}
}
