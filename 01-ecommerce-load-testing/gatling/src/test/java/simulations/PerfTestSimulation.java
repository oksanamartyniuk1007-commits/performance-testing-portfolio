package simulations;

import static assertions.AssertionsMap.ASSERT_MAPPING;
import static config.BaseHelpers.*;
import static io.gatling.javaapi.core.CoreDsl.*;
import static io.gatling.javaapi.http.HttpDsl.*;
import static scenarios.UserFlow.userJourney;
import io.gatling.javaapi.core.Simulation;
import io.gatling.javaapi.core.Assertion;
import scenarios.UserFlow;

/*
 * Run command (PowerShell):
 * mvn clean gatling:test "-Dgatling.simulationClass=simulations.PerfTestSimulation" "-DUSER_COUNT=100" "-DRAMP_UP_PERIOD=20" "-DCHAIRS_PERCENTAGE=50" "-DCART_PERCENTAGE=30"
 */

// Preflight (CORS OPTIONS) requests are not required: all requests are sent to the same origin
// (http://localhost), so the browser never issues preflight requests for this application.
// Reproducing them would add load that real users do not generate.

public class PerfTestSimulation extends Simulation {

    {
        setUp(
                userJourney(CHAIRS_PERCENTAGE, CART_PERCENTAGE)
                        .injectOpen(rampUsers(USER_COUNT).during(RAMP_UP_PERIOD))
        )
                .protocols(HTTP_PROTOCOL)
                .assertions(
                        ASSERT_MAPPING.get(ASSERTION_TYPE).toArray(new Assertion[0])
                );
    }
}




