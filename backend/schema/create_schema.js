var config = require('../config/db');
const fs = require('fs');
var connect_db = config.check_db

function executeQuesries(data, callback) {

    try {
        config.connect(function (err, client, done) {
            if (err) console.log(err);
            else {
                client.query(data, function (err, body) {
                    done();
                    if (err) console.log(err);
                    console.log(body.length);
                    callback();
                })
            }

        })
    } catch (er) {
        console.log(er)
        callback();
    }

}
// C2C Provider: DB Creation
function createCIDB() {
    // C2C Proiver: Check if database exist
    let check_db = "SELECT 1 from pg_database WHERE datname="+"'"+process.env.DB_NAME +"'"

    return new Promise(function (resolve, reject) {

        connect_db.connect(function(err, client) { // connect to postgres db
            if (err)
                console.log('Error while connecting to db: ' + err);
            client.query(check_db, function (err, result) {
                if (!err) {
                    if (result.rows[0] === undefined) {
                        console.log("Database "+process.env.DB_NAME +" unavailable, Creating Database...")
                        client.query('CREATE DATABASE ' + process.env.DB_NAME , function(err) { // create user's db
                            if (!err) {
                                console.log("Database "+ process.env.DB_NAME  + " Created")
                                client.end(); // close the connection
                                resolve("Database "+ process.env.DB_NAME  + " Created")
                            }
                            else {
                                client.end(); // close the connection
                                reject("Unable to create database "+ process.env.DB_NAME )
                            }
                        });
                    }
                    else {
                        resolve()
                    }
                }
                else {
                    console.log("Error:"+err)
                    client.end();
                    reject("Unable to check if DB exist")
                }
            });
        });
    }).catch(err => console.log(err))
}
exports.createCIDB = createCIDB;

async function createCISchema() {
    console.log('Auto Schema Generation Started.')
    try {
        return await new Promise((resolve, reject) => {
            try {
                var fileList = [
                    'table.sql'
                ];
                var alertLoop = async function (i) {
                    if (fileList.length == i) {
                        console.log('Auto Schema Generation End.');
                        resolve();
                    } else if (fileList[i]) {
                        fs.readFile(__dirname + '/' + fileList[i], function (err, data) {
                            if (err) {
                                console.log(err);
                                reject(err); // Reject if file reading fails
                                return;
                            }
                            console.log(`Reading file ${fileList[i]}`);
                            executeQuesries(data.toString(), function () {
                                alertLoop(i + 1);
                            });
                        });
                    }
                };

                alertLoop(0)
            } catch (er) {
                console.log(er);
                reject(er);
            }

        })
    } catch (err) {
        return console.log(err);
    }
    
}
exports.createCISchema = createCISchema;