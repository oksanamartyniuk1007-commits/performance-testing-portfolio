/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 99.9785762379874, "KoPercent": 0.021423762012609412};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.8128481361327049, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.7965576224075261, 500, 1500, "03_01_OpenTableCard"], "isController": false}, {"data": [0.7662268567780379, 500, 1500, "01_01_OpenApplication"], "isController": false}, {"data": [0.7892367066895368, 500, 1500, "05_01_OpenChairsTab"], "isController": false}, {"data": [0.8477793696275072, 500, 1500, "06_01_OpenCart"], "isController": false}, {"data": [0.8409906676238335, 500, 1500, "06_02_OpenCheckout"], "isController": false}, {"data": [0.9410245372363323, 500, 1500, "05_03_AddChairToCart"], "isController": false}, {"data": [0.497841726618705, 500, 1500, "06_03_SubmitOrder"], "isController": false}, {"data": [0.8870503597122302, 500, 1500, "06_03_SubmitOrder-1"], "isController": false}, {"data": [0.8035637612709318, 500, 1500, "05_02_OpenChairCard"], "isController": false}, {"data": [0.6546762589928058, 500, 1500, "06_03_SubmitOrder-0"], "isController": false}, {"data": [0.797929120409906, 500, 1500, "02_01_OpenTablesTab"], "isController": false}, {"data": [0.9435880967672875, 500, 1500, "04_01_AddTableToCart"], "isController": false}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 32674, 7, 0.021423762012609412, 537.6360714941538, 1, 9414, 340.0, 1356.0, 2042.0, 4054.980000000003, 16.5016868346094, 582.7869599540918, 7.977518959528595], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["03_01_OpenTableCard", 4677, 1, 0.021381227282446014, 572.7028009407715, 1, 6701, 347.0, 1180.1999999999998, 1791.2999999999984, 3521.3200000000015, 2.366759103698156, 108.98937661380003, 0.8619261640234399], "isController": false}, {"data": ["01_01_OpenApplication", 4699, 0, 0.0, 669.0815067035533, 144, 8497, 383.0, 1374.0, 2137.0, 4429.0, 2.3732898575319, 123.10745836183781, 0.4334035189047512], "isController": false}, {"data": ["05_01_OpenChairsTab", 2332, 0, 0.0, 601.3996569468272, 121, 7600, 342.0, 1257.1000000000008, 2006.7499999999995, 4032.5400000000045, 1.1870952766130523, 54.49744091439424, 0.40806400133573667], "isController": false}, {"data": ["06_01_OpenCart", 1396, 1, 0.07163323782234957, 462.7843839541552, 21, 5798, 259.5, 1024.6, 1480.8499999999974, 2856.529999999999, 0.7114684535601199, 26.83912194325937, 0.2430034980319947], "isController": false}, {"data": ["06_02_OpenCheckout", 1393, 2, 0.14357501794687724, 489.21966977745865, 15, 5508, 270.0, 1041.2000000000003, 1558.0, 3460.4199999999996, 0.7109682029296177, 45.54946231992931, 0.24543104520747205], "isController": false}, {"data": ["05_03_AddChairToCart", 2323, 0, 0.0, 249.9603960396043, 46, 3515, 149.0, 518.0, 809.5999999999995, 1602.3199999999983, 1.1871180065820406, 0.8010997441985549, 0.7807709112651009], "isController": false}, {"data": ["06_03_SubmitOrder", 1390, 0, 0.0, 1145.0971223021575, 247, 9414, 823.0, 2195.6000000000013, 3120.5000000000005, 6005.149999999997, 0.7107353247216756, 25.59343243808805, 1.1502691175019342], "isController": false}, {"data": ["06_03_SubmitOrder-1", 1390, 0, 0.0, 372.79999999999984, 78, 4294, 218.0, 804.8000000000002, 1109.350000000002, 2524.149999999997, 0.7109436216593322, 25.248218501233666, 0.3054835874317443], "isController": false}, {"data": ["05_02_OpenChairCard", 2329, 0, 0.0, 566.8243881494217, 115, 7171, 327.0, 1225.0, 1878.5, 3531.299999999993, 1.1884508499796396, 55.26525482103329, 0.427659142033144], "isController": false}, {"data": ["06_03_SubmitOrder-0", 1390, 0, 0.0, 772.1323741007186, 167, 6781, 562.0, 1371.7000000000003, 1977.9, 3698.469999999985, 0.7108040165029261, 0.3526454054446565, 0.8449566888959117], "isController": false}, {"data": ["02_01_OpenTablesTab", 4684, 1, 0.02134927412467976, 593.4775832621673, 19, 7395, 335.0, 1267.0, 1898.0, 4074.2999999999993, 2.3674225672382887, 117.62345987543486, 0.8136277667734972], "isController": false}, {"data": ["04_01_AddTableToCart", 4671, 2, 0.04281738385784629, 246.2855919503311, 18, 3961, 150.0, 499.0, 745.5999999999985, 1666.5599999999995, 2.3686864819554367, 1.599839353956102, 1.5214144093953332], "isController": false}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: org.apache.http.NoHttpResponseException/Non HTTP response message: localhost:80 failed to respond", 5, 71.42857142857143, 0.015302687151863868], "isController": false}, {"data": ["Non HTTP response code: org.apache.http.NoHttpResponseException/Checkout form not found (cart may be empty)", 2, 28.571428571428573, 0.006121074860745547], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 32674, 7, "Non HTTP response code: org.apache.http.NoHttpResponseException/Non HTTP response message: localhost:80 failed to respond", 5, "Non HTTP response code: org.apache.http.NoHttpResponseException/Checkout form not found (cart may be empty)", 2, "", "", "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["03_01_OpenTableCard", 4677, 1, "Non HTTP response code: org.apache.http.NoHttpResponseException/Non HTTP response message: localhost:80 failed to respond", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["06_01_OpenCart", 1396, 1, "Non HTTP response code: org.apache.http.NoHttpResponseException/Non HTTP response message: localhost:80 failed to respond", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["06_02_OpenCheckout", 1393, 2, "Non HTTP response code: org.apache.http.NoHttpResponseException/Checkout form not found (cart may be empty)", 2, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["02_01_OpenTablesTab", 4684, 1, "Non HTTP response code: org.apache.http.NoHttpResponseException/Non HTTP response message: localhost:80 failed to respond", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["04_01_AddTableToCart", 4671, 2, "Non HTTP response code: org.apache.http.NoHttpResponseException/Non HTTP response message: localhost:80 failed to respond", 2, "", "", "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
