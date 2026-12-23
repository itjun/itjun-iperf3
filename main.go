package main

import (
	"log"

	"itjun-iperf3/internal/app"
)

func main() {
	desktop := app.NewApp(embeddedResources())
	if err := desktop.Run(); err != nil {
		log.Fatal(err)
	}
}
